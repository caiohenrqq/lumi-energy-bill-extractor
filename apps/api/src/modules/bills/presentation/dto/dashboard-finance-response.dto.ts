import type { FinanceDashboardRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';
import { ApiProperty } from '@nestjs/swagger';
import { CursorPageInfoDto } from './cursor-page-info.dto';

type FinanceDashboardItemDtoProps = {
	referenceMonthDate: string;
	totalAmountWithoutGdBrl: number;
	gdSavingsBrl: number;
};

type FinanceDashboardResponseDtoProps = {
	items: FinanceDashboardItemDto[];
	pageInfo: CursorPageInfoDto;
};

export class FinanceDashboardItemDto {
	@ApiProperty({ format: 'date' })
	public readonly referenceMonthDate: string;
	@ApiProperty()
	public readonly totalAmountWithoutGdBrl: number;
	@ApiProperty()
	public readonly gdSavingsBrl: number;

	private constructor(props: FinanceDashboardItemDtoProps) {
		Object.assign(this, props);
	}

	static fromRecord(record: FinanceDashboardRecord): FinanceDashboardItemDto {
		return new FinanceDashboardItemDto({
			referenceMonthDate: formatUtcDateAsDateOnly(record.referenceMonthDate),
			totalAmountWithoutGdBrl: record.totalAmountWithoutGdBrl,
			gdSavingsBrl: record.gdSavingsBrl,
		});
	}
}

export class FinanceDashboardResponseDto {
	@ApiProperty({ type: () => [FinanceDashboardItemDto] })
	public readonly items: FinanceDashboardItemDto[];
	@ApiProperty({ type: () => CursorPageInfoDto })
	public readonly pageInfo: CursorPageInfoDto;

	private constructor(props: FinanceDashboardResponseDtoProps) {
		Object.assign(this, props);
	}

	static fromResult(input: {
		items: FinanceDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): FinanceDashboardResponseDto {
		return new FinanceDashboardResponseDto({
			items: input.items.map((item) =>
				FinanceDashboardItemDto.fromRecord(item),
			),
			pageInfo: new CursorPageInfoDto({
				nextCursor: input.pageInfo.nextCursor,
				limit: input.pageInfo.limit,
			}),
		});
	}
}
