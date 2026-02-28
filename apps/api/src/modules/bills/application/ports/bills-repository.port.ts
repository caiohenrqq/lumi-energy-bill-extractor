import type { LlmAttemptStatus } from '@shared/constants/llm-attempt-status';
import type { ProcessingStatus } from '@shared/constants/processing-status';

export const BILLS_REPOSITORY = Symbol('BILLS_REPOSITORY');

export type BillRecord = {
	id: string;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: bigint;
	mimeType: string | null;
	storageKey: string | null;
	status: ProcessingStatus;
	createdAt: Date;
	updatedAt: Date;
};

export type BillListRecord = {
	id: string;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: bigint;
	mimeType: string | null;
	storageKey: string | null;
	status: ProcessingStatus;
	customerNumber: string | null;
	referenceMonth: string | null;
	referenceMonthDate: Date | null;
	energyConsumptionKwh: number | null;
	compensatedEnergyKwh: number | null;
	totalAmountWithoutGdBrl: number | null;
	gdSavingsBrl: number | null;
	lastErrorCode: string | null;
	lastErrorMessage: string | null;
	createdAt: Date;
	updatedAt: Date;
};

export type LlmAttemptRecord = {
	id: string;
	billId: string;
	attemptNumber: number;
	provider: string;
	model: string;
	requestId: string | null;
	durationMs: number | null;
	tokensInput: number | null;
	tokensOutput: number | null;
	status: LlmAttemptStatus;
	errorCode: string | null;
	errorMessage: string | null;
	rawResponseJson: unknown | null;
	createdAt: Date;
};

export type CreatePendingBillInput = {
	sha256: string;
	originalFilename: string;
	fileSizeBytes: bigint;
	mimeType: string;
	storageKey: string;
};

export type CreateLlmAttemptInput = {
	billId: string;
	attemptNumber: number;
	provider: string;
	model: string;
	requestId: string | null;
	durationMs: number;
	tokensInput: number | null;
	tokensOutput: number | null;
	status: LlmAttemptStatus;
	errorCode: string | null;
	errorMessage: string | null;
	rawResponseJson: unknown | null;
};

export type MarkBillProcessingSuccessInput = {
	billId: string;
	customerNumber: string | null;
	referenceMonth: string;
	referenceMonthDate: Date;
	extractedJson: Record<string, unknown>;
	energyConsumptionKwh: number | null;
	compensatedEnergyKwh: number | null;
	totalAmountWithoutGdBrl: number | null;
	gdSavingsBrl: number | null;
};

export type MarkBillProcessingFailureInput = {
	billId: string;
	errorCode: string;
	errorMessage: string;
};

export type MarkBillAsPendingForRetryInput = {
	billId: string;
	allowedStatuses: ProcessingStatus[];
};

export type BillsReadFilters = {
	customerNumber: string | null;
	referenceMonthDate: Date | null;
	fromReferenceMonthDate: Date | null;
	toReferenceMonthDate: Date | null;
};

export type BillsPageCursor = {
	createdAt: Date;
	id: string;
};

export type BillsDashboardCursor = {
	referenceMonthDate: Date;
};

export type ListBillsPageInput = {
	filters: BillsReadFilters;
	limit: number;
	cursor: BillsPageCursor | null;
};

export type ListDashboardPageInput = {
	filters: BillsReadFilters;
	limit: number;
	cursor: BillsDashboardCursor | null;
};

export type EnergyDashboardRecord = {
	referenceMonthDate: Date;
	energyConsumptionKwh: number;
	compensatedEnergyKwh: number;
};

export type FinanceDashboardRecord = {
	referenceMonthDate: Date;
	totalAmountWithoutGdBrl: number;
	gdSavingsBrl: number;
};

export interface BillsRepositoryPort {
	findBySha256(sha256: string): Promise<BillRecord | null>;
	findById(id: string): Promise<BillRecord | null>;
	findLlmAttemptsByBillId(billId: string): Promise<LlmAttemptRecord[]>;
	listBillsPage(input: ListBillsPageInput): Promise<{
		items: BillListRecord[];
		nextCursor: BillsPageCursor | null;
	}>;
	listEnergyDashboardPage(input: ListDashboardPageInput): Promise<{
		items: EnergyDashboardRecord[];
		nextCursor: BillsDashboardCursor | null;
	}>;
	listFinanceDashboardPage(input: ListDashboardPageInput): Promise<{
		items: FinanceDashboardRecord[];
		nextCursor: BillsDashboardCursor | null;
	}>;
	createPending(input: CreatePendingBillInput): Promise<BillRecord>;
	createLlmAttempt(input: CreateLlmAttemptInput): Promise<void>;
	getNextLlmAttemptNumber(billId: string): Promise<number>;
	markAsPendingForRetry(
		input: MarkBillAsPendingForRetryInput,
	): Promise<BillRecord | null>;
	markProcessingSuccess(
		input: MarkBillProcessingSuccessInput,
	): Promise<BillRecord>;
	markProcessingFailure(
		input: MarkBillProcessingFailureInput,
	): Promise<BillRecord>;
}
