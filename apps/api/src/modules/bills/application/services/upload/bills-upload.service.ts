import { createHash } from 'node:crypto';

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

@Injectable()
export class BillsUploadService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_STORAGE)
		private readonly billsStorage: BillsStoragePort,
		private readonly billsProcessingService: BillsProcessingService,
		private readonly logger: PinoLogger,
	) {}

	async uploadBill(input: {
		filename: string;
		mimetype: string;
		buffer: Buffer;
	}): Promise<{ bill: BillRecord; duplicated: boolean }> {
		Bill.validateFile(input);

		const sha256 = createHash('sha256').update(input.buffer).digest('hex');
		const existingBill = await this.billsRepository.findBySha256(sha256);
		if (existingBill) {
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
		} catch (error) {
			this.logger.error(
				{
					storageKey,
					error: error instanceof Error ? error.message : 'unknown error',
				},
				'Failed to persist bill metadata. Cleaning up storage.',
			);

			await this.billsStorage.deletePdf(storageKey);

			const duplicatedBill = await this.billsRepository.findBySha256(sha256);
			if (duplicatedBill) {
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
		return { bill: processedBill, duplicated: false };
	}
}
