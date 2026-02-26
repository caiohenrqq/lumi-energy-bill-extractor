// biome-ignore assist/source/organizeImports: <node: breaks biome organizeImports>
import {
	BILLS_REPOSITORY,
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import {
	BILLS_STORAGE,
	type BillsStoragePort,
} from '@modules/bills/application/ports/bills-storage.port';
import { Bill } from '@modules/bills/domain/bill.entity';
import {
	BadRequestException,
	Inject,
	Injectable,
	Logger,
} from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { PROCESSING_STATUS } from '@shared/constants/processing-status';
import { createHash } from 'node:crypto';

@Injectable()
export class BillsService {
	private readonly logger = new Logger(BillsService.name);

	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		@Inject(BILLS_STORAGE)
		private readonly billsStorage: BillsStoragePort,
	) {}

	async uploadBill(input: {
		filename: string;
		mimetype: string;
		buffer: Buffer;
	}): Promise<{ bill: BillRecord; duplicated: boolean }> {
		Bill.validateFile(input);

		const sha256 = createHash('sha256').update(input.buffer).digest('hex');
		const existingBill = await this.billsRepository.findBySha256(sha256);
		if (existingBill) {
			return { bill: existingBill, duplicated: true };
		}

		const storageKey = `${sha256}.pdf`;

		await this.billsStorage.savePdf({
			storageKey,
			content: input.buffer,
			mimeType: input.mimetype,
		});

		try {
			const bill = await this.billsRepository.createPending({
				sha256,
				originalFilename: input.filename,
				fileSizeBytes: BigInt(input.buffer.length),
				mimeType: input.mimetype,
				storageKey,
			});

			if (bill.status !== PROCESSING_STATUS.PENDING) {
				throw new BadRequestException({
					code: ERROR_CODES.VALIDATION_ERROR,
					message: 'Bill was created with an unexpected status.',
				});
			}

			return { bill, duplicated: false };
		} catch (error) {
			this.logger.error(
				`Failed to persist bill metadata for ${storageKey}. Cleaning up storage.`,
				error instanceof Error ? error.stack : undefined,
			);

			await this.billsStorage.deletePdf(storageKey);

			const duplicatedBill = await this.billsRepository.findBySha256(sha256);
			if (duplicatedBill) {
				return { bill: duplicatedBill, duplicated: true };
			}

			if (error instanceof BadRequestException) {
				throw error;
			}

			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Could not persist bill metadata.',
			});
		}
	}
}
