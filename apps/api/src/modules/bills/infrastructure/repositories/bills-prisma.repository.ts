import { PrismaService } from '@core/database/prisma.service';
import {
	type BillRecord,
	type BillsRepositoryPort,
	type CreatePendingBillInput,
} from '@modules/bills/application/ports/bills-repository.port';
import { Injectable } from '@nestjs/common';
import { type Bill as PrismaBill, ProcessingStatus } from '@prisma/client';

@Injectable()
export class PrismaBillsRepository implements BillsRepositoryPort {
	constructor(private readonly prisma: PrismaService) {}

	async findBySha256(sha256: string): Promise<BillRecord | null> {
		const bill = await this.prisma.bill.findUnique({ where: { sha256 } });
		if (!bill) return null;
		return this.toRecord(bill);
	}

	async createPending(input: CreatePendingBillInput): Promise<BillRecord> {
		const bill = await this.prisma.bill.create({
			data: {
				sha256: input.sha256,
				originalFilename: input.originalFilename,
				fileSizeBytes: input.fileSizeBytes,
				mimeType: input.mimeType,
				storageKey: input.storageKey,
				status: ProcessingStatus.PENDING,
			},
		});

		return this.toRecord(bill);
	}

	private toRecord(bill: PrismaBill): BillRecord {
		return {
			id: bill.id,
			sha256: bill.sha256,
			originalFilename: bill.originalFilename,
			fileSizeBytes: bill.fileSizeBytes,
			mimeType: bill.mimeType,
			storageKey: bill.storageKey,
			status: bill.status,
			createdAt: bill.createdAt,
			updatedAt: bill.updatedAt,
		};
	}
}
