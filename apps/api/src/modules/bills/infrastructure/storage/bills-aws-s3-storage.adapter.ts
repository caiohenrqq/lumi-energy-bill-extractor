import type {
	BillsStoragePort,
	SaveBillPdfInput,
} from '@modules/bills/application/ports/bills-storage.port';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillsAwsS3StorageAdapter implements BillsStoragePort {
	async savePdf(_input: SaveBillPdfInput): Promise<void> {
		// Here goes the AWS S3 upload implementation.
	}

	async deletePdf(_storageKey: string): Promise<void> {
		// Here goes the AWS S3 delete implementation.
	}
}
