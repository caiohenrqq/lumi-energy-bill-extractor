import { PrismaService } from '@core/database/prisma.service';
import {
	type BillRecord,
	type BillsRepositoryPort,
	type CreateLlmAttemptInput,
	type CreatePendingBillInput,
	type LlmAttemptRecord,
	type MarkBillProcessingFailureInput,
	type MarkBillProcessingSuccessInput,
} from '@modules/bills/application/ports/bills-repository.port';
import { Injectable } from '@nestjs/common';
import {
	LlmAttemptStatus,
	Prisma,
	type Bill as PrismaBill,
	type LlmAttempt as PrismaLlmAttempt,
	ProcessingStatus,
} from '@prisma/client';

@Injectable()
export class PrismaBillsRepository implements BillsRepositoryPort {
	constructor(private readonly prisma: PrismaService) {}

	async findBySha256(sha256: string): Promise<BillRecord | null> {
		const bill = await this.prisma.bill.findUnique({ where: { sha256 } });
		if (!bill) return null;
		return this.toRecord(bill);
	}

	async findById(id: string): Promise<BillRecord | null> {
		const bill = await this.prisma.bill.findUnique({ where: { id } });
		if (!bill) return null;
		return this.toRecord(bill);
	}

	async findLlmAttemptsByBillId(billId: string): Promise<LlmAttemptRecord[]> {
		const attempts = await this.prisma.llmAttempt.findMany({
			where: { billId },
			orderBy: { attemptNumber: 'asc' },
		});

		return attempts.map((attempt) => this.toLlmAttemptRecord(attempt));
	}

	async createPending(input: CreatePendingBillInput): Promise<BillRecord> {
		const bill = await this.prisma.bill.create({
			data: {
				sha256: input.sha256,
				originalFilename: input.originalFilename,
				fileSizeBytes: input.fileSizeBytes,
				mimeType: input.mimeType,
				storageKey: input.storageKey,
				status: ProcessingStatus.PENDING,
			},
		});

		return this.toRecord(bill);
	}

	async createLlmAttempt(input: CreateLlmAttemptInput): Promise<void> {
		const rawResponseJsonValue =
			input.rawResponseJson === null
				? Prisma.DbNull
				: (input.rawResponseJson as Prisma.InputJsonValue);

		await this.prisma.llmAttempt.create({
			data: {
				billId: input.billId,
				attemptNumber: input.attemptNumber,
				provider: input.provider,
				model: input.model,
				requestId: input.requestId,
				durationMs: input.durationMs,
				tokensInput: input.tokensInput,
				tokensOutput: input.tokensOutput,
				status:
					input.status === 'SUCCESS'
						? LlmAttemptStatus.SUCCESS
						: LlmAttemptStatus.FAILURE,
				errorCode: input.errorCode,
				errorMessage: input.errorMessage,
				rawResponseJson: rawResponseJsonValue,
			},
		});
	}

	async markProcessingSuccess(
		input: MarkBillProcessingSuccessInput,
	): Promise<BillRecord> {
		const bill = await this.prisma.bill.update({
			where: { id: input.billId },
			data: {
				status: ProcessingStatus.SUCCESS,
				customerNumber: input.customerNumber,
				referenceMonth: input.referenceMonth,
				referenceMonthDate: input.referenceMonthDate,
				extractedJson: input.extractedJson as Prisma.InputJsonValue,
				energyConsumptionKwh: input.energyConsumptionKwh,
				compensatedEnergyKwh: input.compensatedEnergyKwh,
				totalAmountWithoutGdBrl: input.totalAmountWithoutGdBrl,
				gdSavingsBrl: input.gdSavingsBrl,
				lastErrorCode: null,
				lastErrorMessage: null,
			},
		});

		return this.toRecord(bill);
	}

	async markProcessingFailure(
		input: MarkBillProcessingFailureInput,
	): Promise<BillRecord> {
		const bill = await this.prisma.bill.update({
			where: { id: input.billId },
			data: {
				status: ProcessingStatus.FAILURE,
				lastErrorCode: input.errorCode,
				lastErrorMessage: input.errorMessage,
			},
		});

		return this.toRecord(bill);
	}

	private toRecord(bill: PrismaBill): BillRecord {
		return {
			id: bill.id,
			sha256: bill.sha256,
			originalFilename: bill.originalFilename,
			fileSizeBytes: bill.fileSizeBytes,
			mimeType: bill.mimeType,
			storageKey: bill.storageKey,
			status: bill.status,
			createdAt: bill.createdAt,
			updatedAt: bill.updatedAt,
		};
	}

	private toLlmAttemptRecord(attempt: PrismaLlmAttempt): LlmAttemptRecord {
		return {
			id: attempt.id,
			billId: attempt.billId,
			attemptNumber: attempt.attemptNumber,
			provider: attempt.provider,
			model: attempt.model,
			requestId: attempt.requestId,
			durationMs: attempt.durationMs,
			tokensInput: attempt.tokensInput,
			tokensOutput: attempt.tokensOutput,
			status: attempt.status,
			errorCode: attempt.errorCode,
			errorMessage: attempt.errorMessage,
			rawResponseJson: attempt.rawResponseJson as unknown,
			createdAt: attempt.createdAt,
		};
	}
}
