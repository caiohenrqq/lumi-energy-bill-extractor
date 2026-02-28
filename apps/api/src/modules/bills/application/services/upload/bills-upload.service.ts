import { createHash } from 'node:crypto';

import { buildErrorLog } from '@core/logger/log-error';
import { sanitizeLogString } from '@core/logger/log-sanitizer';
import { RequestContextService } from '@core/request-context/request-context.service';
import {
	BILLS_REPOSITORY,
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import {
	BILLS_STORAGE,
	type BillsStoragePort,
} from '@modules/bills/application/ports/bills-storage.port';
import { Bill } from '@modules/bills/domain/bill.entity';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { PROCESSING_STATUS } from '@shared/constants/processing-status';
import { PinoLogger } from 'nestjs-pino';
import { BillsProcessingService } from '../processing/bills-processing.service';
import { BillsRetryService } from '../retry/bills-retry.service';

@Injectable()
export class BillsUploadService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_STORAGE)
		private readonly billsStorage: BillsStoragePort,
		private readonly billsProcessingService: BillsProcessingService,
		private readonly billsRetryService: BillsRetryService,
		private readonly requestContext: RequestContextService,
		private readonly logger: PinoLogger,
	) {}

	async uploadBill(input: {
		filename: string;
		mimetype: string;
		buffer: Buffer;
	}): Promise<{ bill: BillRecord; duplicated: boolean }> {
		Bill.validateFile(input);
		const requestId = this.requestContext.getRequestId();

		const sha256 = createHash('sha256').update(input.buffer).digest('hex');
		this.logger.info(
			{
				event: 'bill.upload.start',
				requestId,
				filename: sanitizeLogString(input.filename),
				mimeType: sanitizeLogString(input.mimetype),
				fileSizeBytes: input.buffer.length,
				sha256,
			},
			'Bill upload accepted.',
		);

		const existingBill = await this.billsRepository.findBySha256(sha256);
		if (existingBill) {
			if (existingBill.status === PROCESSING_STATUS.FAILURE) {
				const retriedBill = await this.billsRetryService.retryFailedBillById(
					existingBill.id,
				);
				return { bill: retriedBill, duplicated: false };
			}
			if (existingBill.status === PROCESSING_STATUS.PENDING) {
				throw new BadRequestException({
					code: ERROR_CODES.VALIDATION_ERROR,
					message: 'Bill is already pending processing.',
				});
			}

			this.logger.info(
				{
					event: 'bill.duplicate_ignored',
					requestId,
					billId: existingBill.id,
					status: existingBill.status,
					sha256,
				},
				'Duplicate bill detected by hash.',
			);
			return { bill: existingBill, duplicated: true };
		}

		const storageKey = `${sha256}.pdf`;

		await this.billsStorage.savePdf({
			storageKey,
			content: input.buffer,
			mimeType: input.mimetype,
		});

		let bill: BillRecord;
		try {
			bill = await this.billsRepository.createPending({
				sha256,
				originalFilename: input.filename,
				fileSizeBytes: BigInt(input.buffer.length),
				mimeType: input.mimetype,
				storageKey,
			});

			if (bill.status !== PROCESSING_STATUS.PENDING) {
				throw new BadRequestException({
					code: ERROR_CODES.VALIDATION_ERROR,
					message: 'Bill was created with an unexpected status.',
				});
			}
			this.logger.info(
				{
					event: 'bill.upload.persisted',
					requestId,
					billId: bill.id,
					storageKey,
					sha256,
				},
				'Pending bill metadata persisted.',
			);
		} catch (error) {
			this.logger.error(
				{
					event: 'bill.upload.fail',
					requestId,
					storageKey,
					sha256,
					...buildErrorLog(error, { includeStack: true }),
				},
				'Failed to persist bill metadata. Cleaning up storage.',
			);

			await this.billsStorage.deletePdf(storageKey);

			const duplicatedBill = await this.billsRepository.findBySha256(sha256);
			if (duplicatedBill) {
				this.logger.info(
					{
						event: 'bill.duplicate_ignored',
						requestId,
						billId: duplicatedBill.id,
						sha256,
					},
					'Duplicate bill detected after persistence race.',
				);
				return { bill: duplicatedBill, duplicated: true };
			}

			if (error instanceof BadRequestException) {
				throw error;
			}

			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Could not persist bill metadata.',
			});
		}

		const processedBill = await this.billsProcessingService.processPendingBill(
			bill,
			input.buffer,
		);
		this.logger.info(
			{
				event: 'bill.uploaded',
				requestId,
				billId: processedBill.id,
				status: processedBill.status,
				sha256,
			},
			'Bill upload flow completed.',
		);
		return { bill: processedBill, duplicated: false };
	}
}
