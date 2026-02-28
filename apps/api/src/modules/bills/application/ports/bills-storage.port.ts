export const BILLS_STORAGE = Symbol('BILLS_STORAGE');

export type SaveBillPdfInput = {
	storageKey: string;
	content: Buffer;
	mimeType: string;
};

export interface BillsStoragePort {
	savePdf(input: SaveBillPdfInput): Promise<void>;
	readPdf(storageKey: string): Promise<Buffer>;
	deletePdf(storageKey: string): Promise<void>;
}
