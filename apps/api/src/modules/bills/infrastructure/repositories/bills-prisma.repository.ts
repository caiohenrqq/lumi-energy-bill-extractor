import { PrismaService } from '@core/database/prisma.service';
import {
	type BillListRecord,
	type BillRecord,
	type BillsRepositoryPort,
	type CreateLlmAttemptInput,
	type CreatePendingBillInput,
	type EnergyDashboardRecord,
	type FinanceDashboardRecord,
	type ListBillsPageInput,
	type ListDashboardPageInput,
	type LlmAttemptRecord,
	type MarkBillAsPendingForRetryInput,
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

	async listBillsPage(input: ListBillsPageInput): Promise<{
		items: BillListRecord[];
		nextCursor: ListBillsPageInput['cursor'];
	}> {
		const where = this.buildBillsWhere(input);
		const rows = await this.prisma.bill.findMany({
			where,
			orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
			take: input.limit + 1,
		});

		const hasNext = rows.length > input.limit;
		const items = (hasNext ? rows.slice(0, input.limit) : rows).map((row) =>
			this.toBillListRecord(row),
		);
		const lastItem = items.at(-1);

		return {
			items,
			nextCursor:
				hasNext && lastItem
					? {
							createdAt: lastItem.createdAt,
							id: lastItem.id,
						}
					: null,
		};
	}

	async listEnergyDashboardPage(input: ListDashboardPageInput): Promise<{
		items: EnergyDashboardRecord[];
		nextCursor: ListDashboardPageInput['cursor'];
	}> {
		const rows = await this.prisma.bill.groupBy({
			by: ['referenceMonthDate'],
			where: this.buildDashboardWhere(input),
			_sum: {
				energyConsumptionKwh: true,
				compensatedEnergyKwh: true,
			},
			orderBy: { referenceMonthDate: 'desc' },
			take: input.limit + 1,
		});

		const hasNext = rows.length > input.limit;
		const pageRows = hasNext ? rows.slice(0, input.limit) : rows;
		const items = pageRows.map((row) => ({
			referenceMonthDate: row.referenceMonthDate as Date,
			energyConsumptionKwh:
				this.decimalToNumber(row._sum.energyConsumptionKwh) ?? 0,
			compensatedEnergyKwh:
				this.decimalToNumber(row._sum.compensatedEnergyKwh) ?? 0,
		}));
		const lastItem = items.at(-1);

		return {
			items,
			nextCursor:
				hasNext && lastItem
					? { referenceMonthDate: lastItem.referenceMonthDate }
					: null,
		};
	}

	async listFinanceDashboardPage(input: ListDashboardPageInput): Promise<{
		items: FinanceDashboardRecord[];
		nextCursor: ListDashboardPageInput['cursor'];
	}> {
		const rows = await this.prisma.bill.groupBy({
			by: ['referenceMonthDate'],
			where: this.buildDashboardWhere(input),
			_sum: {
				totalAmountWithoutGdBrl: true,
				gdSavingsBrl: true,
			},
			orderBy: { referenceMonthDate: 'desc' },
			take: input.limit + 1,
		});

		const hasNext = rows.length > input.limit;
		const pageRows = hasNext ? rows.slice(0, input.limit) : rows;
		const items = pageRows.map((row) => ({
			referenceMonthDate: row.referenceMonthDate as Date,
			totalAmountWithoutGdBrl:
				this.decimalToNumber(row._sum.totalAmountWithoutGdBrl) ?? 0,
			gdSavingsBrl: this.decimalToNumber(row._sum.gdSavingsBrl) ?? 0,
		}));
		const lastItem = items.at(-1);

		return {
			items,
			nextCursor:
				hasNext && lastItem
					? { referenceMonthDate: lastItem.referenceMonthDate }
					: null,
		};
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

	async getNextLlmAttemptNumber(billId: string): Promise<number> {
		const aggregate = await this.prisma.llmAttempt.aggregate({
			where: { billId },
			_max: { attemptNumber: true },
		});
		return (aggregate._max.attemptNumber ?? 0) + 1;
	}

	async markAsPendingForRetry(
		input: MarkBillAsPendingForRetryInput,
	): Promise<BillRecord | null> {
		const result = await this.prisma.bill.updateMany({
			where: {
				id: input.billId,
				status: {
					in: input.allowedStatuses.map((status) => status as ProcessingStatus),
				},
			},
			data: {
				status: ProcessingStatus.PENDING,
				lastErrorCode: null,
				lastErrorMessage: null,
			},
		});

		if (result.count === 0) {
			return null;
		}

		const updated = await this.prisma.bill.findUnique({
			where: { id: input.billId },
		});

		return updated ? this.toRecord(updated) : null;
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

	private buildBillsWhere(input: ListBillsPageInput): Prisma.BillWhereInput {
		const andConditions: Prisma.BillWhereInput[] = [];

		if (input.filters.customerNumber) {
			andConditions.push({ customerNumber: input.filters.customerNumber });
		}

		if (input.filters.referenceMonthDate) {
			andConditions.push({
				referenceMonthDate: input.filters.referenceMonthDate,
			});
		} else {
			const dateFilter: Prisma.DateTimeNullableFilter = {};
			if (input.filters.fromReferenceMonthDate) {
				dateFilter.gte = input.filters.fromReferenceMonthDate;
			}
			if (input.filters.toReferenceMonthDate) {
				dateFilter.lte = input.filters.toReferenceMonthDate;
			}
			if (Object.keys(dateFilter).length > 0) {
				andConditions.push({ referenceMonthDate: dateFilter });
			}
		}

		if (input.cursor) {
			andConditions.push({
				OR: [
					{ createdAt: { lt: input.cursor.createdAt } },
					{
						createdAt: input.cursor.createdAt,
						id: { lt: input.cursor.id },
					},
				],
			});
		}

		if (andConditions.length === 0) {
			return {};
		}

		return { AND: andConditions };
	}

	private buildDashboardWhere(
		input: ListDashboardPageInput,
	): Prisma.BillWhereInput {
		const referenceMonthDate: Prisma.DateTimeNullableFilter = { not: null };

		if (input.filters.referenceMonthDate) {
			referenceMonthDate.equals = input.filters.referenceMonthDate;
		} else {
			if (input.filters.fromReferenceMonthDate) {
				referenceMonthDate.gte = input.filters.fromReferenceMonthDate;
			}
			if (input.filters.toReferenceMonthDate) {
				referenceMonthDate.lte = input.filters.toReferenceMonthDate;
			}
		}

		if (input.cursor) {
			referenceMonthDate.lt = input.cursor.referenceMonthDate;
		}

		const where: Prisma.BillWhereInput = {
			status: ProcessingStatus.SUCCESS,
			referenceMonthDate,
		};

		if (input.filters.customerNumber) {
			where.customerNumber = input.filters.customerNumber;
		}

		return where;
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

	private toBillListRecord(bill: PrismaBill): BillListRecord {
		return {
			id: bill.id,
			sha256: bill.sha256,
			originalFilename: bill.originalFilename,
			fileSizeBytes: bill.fileSizeBytes,
			mimeType: bill.mimeType,
			storageKey: bill.storageKey,
			status: bill.status,
			customerNumber: bill.customerNumber,
			referenceMonth: bill.referenceMonth,
			referenceMonthDate: bill.referenceMonthDate,
			energyConsumptionKwh: this.decimalToNumber(bill.energyConsumptionKwh),
			compensatedEnergyKwh: this.decimalToNumber(bill.compensatedEnergyKwh),
			totalAmountWithoutGdBrl: this.decimalToNumber(
				bill.totalAmountWithoutGdBrl,
			),
			gdSavingsBrl: this.decimalToNumber(bill.gdSavingsBrl),
			lastErrorCode: bill.lastErrorCode,
			lastErrorMessage: bill.lastErrorMessage,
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

	private decimalToNumber(value: Prisma.Decimal | null): number | null {
		if (value === null) return null;
		return value.toNumber();
	}
}
