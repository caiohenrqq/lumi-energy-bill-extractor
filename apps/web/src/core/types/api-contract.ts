export type BillStatus = 'PENDING' | 'SUCCESS' | 'FAILURE';

export type BillListItem = {
	id: string;
	status: BillStatus;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: string;
	mimeType: string | null;
	storageKey: string | null;
	customerNumber: string | null;
	referenceMonth: string | null;
	referenceMonthDate: string | null;
	energyConsumptionKwh: number | null;
	compensatedEnergyKwh: number | null;
	totalAmountWithoutGdBrl: number | null;
	gdSavingsBrl: number | null;
	lastErrorCode: string | null;
	lastErrorMessage: string | null;
	createdAt: string;
	updatedAt: string;
};

export type CursorPageInfo = {
	nextCursor: string | null;
	limit: number;
};

export type BillsListResponse = {
	items: BillListItem[];
	pageInfo: CursorPageInfo;
};

export type BillUploadResponse = {
	id: string;
	status: BillStatus;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: string;
	mimeType: string | null;
	storageKey: string | null;
	createdAt: string;
	updatedAt: string;
	duplicated: boolean;
};

export type EnergyDashboardItem = {
	referenceMonthDate: string;
	energyConsumptionKwh: number;
	compensatedEnergyKwh: number;
};

export type FinanceDashboardItem = {
	referenceMonthDate: string;
	totalAmountWithoutGdBrl: number;
	gdSavingsBrl: number;
};

export type EnergyDashboardResponse = {
	items: EnergyDashboardItem[];
	pageInfo: CursorPageInfo;
};

export type FinanceDashboardResponse = {
	items: FinanceDashboardItem[];
	pageInfo: CursorPageInfo;
};

export type LlmAttempt = {
	id: string;
	billId: string;
	attemptNumber: number;
	provider: string;
	model: string;
	requestId: string | null;
	durationMs: number | null;
	tokensInput: number | null;
	tokensOutput: number | null;
	status: 'SUCCESS' | 'FAILURE';
	errorCode: string | null;
	errorMessage: string | null;
	rawResponseJson: unknown;
	createdAt: string;
};

export type HealthResponse = {
	status: 'ok';
};
