import type {
	BillsStoragePort,
	SaveBillPdfInput,
} from '@modules/bills/application/ports/bills-storage.port';
import { Injectable, NotImplementedException } from '@nestjs/common';

@Injectable()
export class BillsGcsStorageAdapter implements BillsStoragePort {
	async savePdf(_input: SaveBillPdfInput): Promise<void> {
		throw new NotImplementedException(
			'Google Cloud Storage adapter is not implemented yet.',
		);
	}

	async readPdf(_storageKey: string): Promise<Buffer> {
		throw new NotImplementedException(
			'Google Cloud Storage adapter is not implemented yet.',
		);
	}

	async deletePdf(_storageKey: string): Promise<void> {
		throw new NotImplementedException(
			'Google Cloud Storage adapter is not implemented yet.',
		);
	}
}
