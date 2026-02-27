// biome-ignore assist/source/organizeImports: <node: breaks biome organizeImports>
import { AppConfigService } from '@core/config/app/app-config.service';
import type {
	BillsStoragePort,
	SaveBillPdfInput,
} from '@modules/bills/application/ports/bills-storage.port';
import { Injectable } from '@nestjs/common';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

@Injectable()
export class BillsLocalDiskStorageAdapter implements BillsStoragePort {
	constructor(private readonly appConfig: AppConfigService) {}

	async savePdf(input: SaveBillPdfInput): Promise<void> {
		const uploadDir = this.appConfig.uploadDir;
		await mkdir(uploadDir, { recursive: true });
		await writeFile(resolve(uploadDir, input.storageKey), input.content);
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
