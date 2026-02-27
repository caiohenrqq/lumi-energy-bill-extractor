import type { EnergyDashboardRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';

export class EnergyDashboardItemDto {
	private constructor(
		public readonly referenceMonthDate: string,
		public readonly energyConsumptionKwh: number,
		public readonly compensatedEnergyKwh: number,
	) {}

	static fromRecord(record: EnergyDashboardRecord): EnergyDashboardItemDto {
		return new EnergyDashboardItemDto(
			formatUtcDateAsDateOnly(record.referenceMonthDate),
			record.energyConsumptionKwh,
			record.compensatedEnergyKwh,
		);
	}
}

export class EnergyDashboardResponseDto {
	private constructor(
		public readonly items: EnergyDashboardItemDto[],
		public readonly pageInfo: { nextCursor: string | null; limit: number },
	) {}

	static fromResult(input: {
		items: EnergyDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): EnergyDashboardResponseDto {
		return new EnergyDashboardResponseDto(
			input.items.map((item) => EnergyDashboardItemDto.fromRecord(item)),
			input.pageInfo,
		);
	}
}
