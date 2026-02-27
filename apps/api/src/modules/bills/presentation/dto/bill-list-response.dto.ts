import type { BillListRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';
import { ApiProperty } from '@nestjs/swagger';
import { CursorPageInfoDto } from './cursor-page-info.dto';

type BillListItemDtoProps = {
	id: string;
	status: string;
	sha256: string;
	originalFilename: string;
	fileSizeBytes: string;
	mimeType: string | null;
	storageKey: string | null;
	customerNumber: string | null;
	referenceMonth: string | null;
	referenceMonthDate: string | null;
	energyConsumptionKwh: number | null;
	compensatedEnergyKwh: number | null;
	totalAmountWithoutGdBrl: number | null;
	gdSavingsBrl: number | null;
	lastErrorCode: string | null;
	lastErrorMessage: string | null;
	createdAt: string;
	updatedAt: string;
};

type BillsListResponseDtoProps = {
	items: BillListItemDto[];
	pageInfo: CursorPageInfoDto;
};

export class BillListItemDto {
	@ApiProperty()
	public readonly id: string;
	@ApiProperty()
	public readonly status: string;
	@ApiProperty()
	public readonly sha256: string;
	@ApiProperty()
	public readonly originalFilename: string;
	@ApiProperty({
		description: 'Serialized bigint value in bytes.',
	})
	public readonly fileSizeBytes: string;
	@ApiProperty({ nullable: true })
	public readonly mimeType: string | null;
	@ApiProperty({ nullable: true })
	public readonly storageKey: string | null;
	@ApiProperty({ nullable: true })
	public readonly customerNumber: string | null;
	@ApiProperty({ nullable: true })
	public readonly referenceMonth: string | null;
	@ApiProperty({ nullable: true, format: 'date' })
	public readonly referenceMonthDate: string | null;
	@ApiProperty({ nullable: true })
	public readonly energyConsumptionKwh: number | null;
	@ApiProperty({ nullable: true })
	public readonly compensatedEnergyKwh: number | null;
	@ApiProperty({ nullable: true })
	public readonly totalAmountWithoutGdBrl: number | null;
	@ApiProperty({ nullable: true })
	public readonly gdSavingsBrl: number | null;
	@ApiProperty({ nullable: true })
	public readonly lastErrorCode: string | null;
	@ApiProperty({ nullable: true })
	public readonly lastErrorMessage: string | null;
	@ApiProperty({ format: 'date-time' })
	public readonly createdAt: string;
	@ApiProperty({ format: 'date-time' })
	public readonly updatedAt: string;

	private constructor(props: BillListItemDtoProps) {
		Object.assign(this, props);
	}

	static fromRecord(record: BillListRecord): BillListItemDto {
		return new BillListItemDto({
			id: record.id,
			status: record.status,
			sha256: record.sha256,
			originalFilename: record.originalFilename,
			fileSizeBytes: record.fileSizeBytes.toString(),
			mimeType: record.mimeType,
			storageKey: record.storageKey,
			customerNumber: record.customerNumber,
			referenceMonth: record.referenceMonth,
			referenceMonthDate: record.referenceMonthDate
				? formatUtcDateAsDateOnly(record.referenceMonthDate)
				: null,
			energyConsumptionKwh: record.energyConsumptionKwh,
			compensatedEnergyKwh: record.compensatedEnergyKwh,
			totalAmountWithoutGdBrl: record.totalAmountWithoutGdBrl,
			gdSavingsBrl: record.gdSavingsBrl,
			lastErrorCode: record.lastErrorCode,
			lastErrorMessage: record.lastErrorMessage,
			createdAt: record.createdAt.toISOString(),
			updatedAt: record.updatedAt.toISOString(),
		});
	}
}

export class BillsListResponseDto {
	@ApiProperty({ type: () => [BillListItemDto] })
	public readonly items: BillListItemDto[];
	@ApiProperty({ type: () => CursorPageInfoDto })
	public readonly pageInfo: CursorPageInfoDto;

	private constructor(props: BillsListResponseDtoProps) {
		Object.assign(this, props);
	}

	static fromResult(input: {
		items: BillListRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): BillsListResponseDto {
		return new BillsListResponseDto({
			items: input.items.map((item) => BillListItemDto.fromRecord(item)),
			pageInfo: new CursorPageInfoDto({
				nextCursor: input.pageInfo.nextCursor,
				limit: input.pageInfo.limit,
			}),
		});
	}
}
