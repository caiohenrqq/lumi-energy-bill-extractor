import { buildErrorLog } from '@core/logger/log-error';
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
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { PROCESSING_STATUS } from '@shared/constants/processing-status';
import { PinoLogger } from 'nestjs-pino';
import { BillsProcessingService } from '../processing/bills-processing.service';

@Injectable()
export class BillsRetryService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_STORAGE)
		private readonly billsStorage: BillsStoragePort,
		private readonly billsProcessingService: BillsProcessingService,
		private readonly requestContext: RequestContextService,
		private readonly logger: PinoLogger,
	) {}

	async retryFailedBillById(billId: string): Promise<BillRecord> {
		return this.retryBillById(billId, [PROCESSING_STATUS.FAILURE], 'duplicate');
	}

	async forceRetryById(billId: string): Promise<BillRecord> {
		return this.retryBillById(
			billId,
			[PROCESSING_STATUS.SUCCESS, PROCESSING_STATUS.FAILURE],
			'force',
		);
	}

	private async retryBillById(
		billId: string,
		allowedStatuses: Array<
			typeof PROCESSING_STATUS.SUCCESS | typeof PROCESSING_STATUS.FAILURE
		>,
		source: 'duplicate' | 'force',
	): Promise<BillRecord> {
		const requestId = this.requestContext.getRequestId();
		const bill = await this.billsRepository.findById(billId);
		if (!bill) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill not found.',
			});
		}

		if (bill.status === PROCESSING_STATUS.PENDING) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill is already pending processing.',
			});
		}

		if (!allowedStatuses.includes(bill.status)) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: `Bill with status ${bill.status} cannot be retried from ${source} flow.`,
			});
		}

		if (!bill.storageKey) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill storage key is missing.',
			});
		}

		const pendingBill = await this.billsRepository.markAsPendingForRetry({
			billId,
			allowedStatuses,
		});
		if (!pendingBill) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill could not be moved to pending for retry.',
			});
		}

		let pdfBuffer: Buffer;
		try {
			pdfBuffer = await this.billsStorage.readPdf(
				pendingBill.storageKey as string,
			);
		} catch (error) {
			this.logger.error(
				{
					event: 'bill.retry.fail',
					requestId,
					billId,
					storageKey: pendingBill.storageKey,
					...buildErrorLog(error, { includeStack: true, isOperational: true }),
				},
				'Could not read bill file for retry.',
			);
			await this.billsRepository.markProcessingFailure({
				billId,
				errorCode: ERROR_CODES.VALIDATION_ERROR,
				errorMessage: 'Could not read persisted bill file for retry.',
			});
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Could not read persisted bill file for retry.',
			});
		}

		const startingAttemptNumber =
			await this.billsRepository.getNextLlmAttemptNumber(billId);

		this.logger.info(
			{
				event: 'bill.retry_requested',
				requestId,
				billId,
				fromStatus: bill.status,
				source,
				startingAttemptNumber,
			},
			'Retrying existing bill processing.',
		);

		return this.billsProcessingService.processPendingBill(
			pendingBill,
			pdfBuffer,
			{
				startingAttemptNumber,
			},
		);
	}
}
