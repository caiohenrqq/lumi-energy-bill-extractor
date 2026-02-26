import type {
	BillsStoragePort,
	SaveBillPdfInput,
} from '@modules/bills/application/ports/bills-storage.port';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillsGcsStorageAdapter implements BillsStoragePort {
	async savePdf(_input: SaveBillPdfInput): Promise<void> {
		// Here goes the Google Cloud Storage upload implementation.
	}

	async deletePdf(_storageKey: string): Promise<void> {
		// Here goes the Google Cloud Storage delete implementation.
	}
}
