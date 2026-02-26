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

export type CreatePendingBillInput = {
	sha256: string;
	originalFilename: string;
	fileSizeBytes: bigint;
	mimeType: string;
	storageKey: string;
};

export interface BillsRepositoryPort {
	findBySha256(sha256: string): Promise<BillRecord | null>;
	createPending(input: CreatePendingBillInput): Promise<BillRecord>;
}
