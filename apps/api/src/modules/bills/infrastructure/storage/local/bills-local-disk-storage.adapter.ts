import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AppConfigService } from '@core/config/app/app-config.service';
import type {
	BillsStoragePort,
	SaveBillPdfInput,
} from '@modules/bills/application/ports/bills-storage.port';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillsLocalDiskStorageAdapter implements BillsStoragePort {
	constructor(private readonly appConfig: AppConfigService) {}

	async savePdf(input: SaveBillPdfInput): Promise<void> {
		const uploadDir = this.appConfig.uploadDir;
		await mkdir(uploadDir, { recursive: true });
		await writeFile(resolve(uploadDir, input.storageKey), input.content);
	}

	async readPdf(storageKey: string): Promise<Buffer> {
		return readFile(resolve(this.appConfig.uploadDir, storageKey));
	}

	async deletePdf(storageKey: string): Promise<void> {
		const filePath = resolve(this.appConfig.uploadDir, storageKey);
		try {
			await unlink(filePath);
		} catch (error) {
			if ((error as { code?: string }).code !== 'ENOENT') {
				throw error;
			}
		}
	}
}
