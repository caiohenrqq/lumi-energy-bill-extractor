import type { FinanceDashboardRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';

export class FinanceDashboardItemDto {
	private constructor(
		public readonly referenceMonthDate: string,
		public readonly totalAmountWithoutGdBrl: number,
		public readonly gdSavingsBrl: number,
	) {}

	static fromRecord(record: FinanceDashboardRecord): FinanceDashboardItemDto {
		return new FinanceDashboardItemDto(
			formatUtcDateAsDateOnly(record.referenceMonthDate),
			record.totalAmountWithoutGdBrl,
			record.gdSavingsBrl,
		);
	}
}

export class FinanceDashboardResponseDto {
	private constructor(
		public readonly items: FinanceDashboardItemDto[],
		public readonly pageInfo: { nextCursor: string | null; limit: number },
	) {}

	static fromResult(input: {
		items: FinanceDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): FinanceDashboardResponseDto {
		return new FinanceDashboardResponseDto(
			input.items.map((item) => FinanceDashboardItemDto.fromRecord(item)),
			input.pageInfo,
		);
	}
}
