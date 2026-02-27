import type { EnergyDashboardRecord } from '@modules/bills/application/ports/bills-repository.port';
import { formatUtcDateAsDateOnly } from '@modules/bills/domain/reference-month';
import { ApiProperty } from '@nestjs/swagger';
import { CursorPageInfoDto } from './cursor-page-info.dto';

type EnergyDashboardItemDtoProps = {
	referenceMonthDate: string;
	energyConsumptionKwh: number;
	compensatedEnergyKwh: number;
};

type EnergyDashboardResponseDtoProps = {
	items: EnergyDashboardItemDto[];
	pageInfo: CursorPageInfoDto;
};

export class EnergyDashboardItemDto {
	@ApiProperty({ format: 'date' })
	public readonly referenceMonthDate: string;
	@ApiProperty()
	public readonly energyConsumptionKwh: number;
	@ApiProperty()
	public readonly compensatedEnergyKwh: number;

	private constructor(props: EnergyDashboardItemDtoProps) {
		Object.assign(this, props);
	}

	static fromRecord(record: EnergyDashboardRecord): EnergyDashboardItemDto {
		return new EnergyDashboardItemDto({
			referenceMonthDate: formatUtcDateAsDateOnly(record.referenceMonthDate),
			energyConsumptionKwh: record.energyConsumptionKwh,
			compensatedEnergyKwh: record.compensatedEnergyKwh,
		});
	}
}

export class EnergyDashboardResponseDto {
	@ApiProperty({ type: () => [EnergyDashboardItemDto] })
	public readonly items: EnergyDashboardItemDto[];
	@ApiProperty({ type: () => CursorPageInfoDto })
	public readonly pageInfo: CursorPageInfoDto;

	private constructor(props: EnergyDashboardResponseDtoProps) {
		Object.assign(this, props);
	}

	static fromResult(input: {
		items: EnergyDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}): EnergyDashboardResponseDto {
		return new EnergyDashboardResponseDto({
			items: input.items.map((item) => EnergyDashboardItemDto.fromRecord(item)),
			pageInfo: new CursorPageInfoDto({
				nextCursor: input.pageInfo.nextCursor,
				limit: input.pageInfo.limit,
			}),
		});
	}
}
