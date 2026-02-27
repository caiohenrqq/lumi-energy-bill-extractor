import type { BillListRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';

export class BillListItemDto {
	private constructor(
		public readonly id: string,
		public readonly status: string,
		public readonly sha256: string,
		public readonly originalFilename: string,
		public readonly fileSizeBytes: string,
		public readonly mimeType: string | null,
		public readonly storageKey: string | null,
		public readonly customerNumber: string | null,
		public readonly referenceMonth: string | null,
		public readonly referenceMonthDate: string | null,
		public readonly energyConsumptionKwh: number | null,
		public readonly compensatedEnergyKwh: number | null,
		public readonly totalAmountWithoutGdBrl: number | null,
		public readonly gdSavingsBrl: number | null,
		public readonly lastErrorCode: string | null,
		public readonly lastErrorMessage: string | null,
		public readonly createdAt: string,
		public readonly updatedAt: string,
	) {}

	static fromRecord(record: BillListRecord): BillListItemDto {
		return new BillListItemDto(
			record.id,
			record.status,
			record.sha256,
			record.originalFilename,
			record.fileSizeBytes.toString(),
			record.mimeType,
			record.storageKey,
			record.customerNumber,
			record.referenceMonth,
			record.referenceMonthDate
				? formatUtcDateAsDateOnly(record.referenceMonthDate)
				: null,
			record.energyConsumptionKwh,
			record.compensatedEnergyKwh,
			record.totalAmountWithoutGdBrl,
			record.gdSavingsBrl,
			record.lastErrorCode,
			record.lastErrorMessage,
			record.createdAt.toISOString(),
			record.updatedAt.toISOString(),
		);
	}
}

export class BillsListResponseDto {
	private constructor(
		public readonly items: BillListItemDto[],
		public readonly pageInfo: { nextCursor: string | null; limit: number },
	) {}

	static fromResult(input: {
		items: BillListRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): BillsListResponseDto {
		return new BillsListResponseDto(
			input.items.map((item) => BillListItemDto.fromRecord(item)),
			input.pageInfo,
		);
	}
}
