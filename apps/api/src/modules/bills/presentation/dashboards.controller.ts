import { BillsDashboardsService } from '@modules/bills/application/services/dashboards/bills-dashboards.service';
import { FinanceDashboardResponseDto } from '@modules/bills/presentation/dto/dashboard-finance-response.dto';
import type { DashboardQueryDto } from '@modules/bills/presentation/dto/dashboard-query.dto';
import { Controller, Get, Query } from '@nestjs/common';
import {
	ApiOkResponse,
	ApiOperation,
	ApiQuery,
	ApiTags,
} from '@nestjs/swagger';
import { EnergyDashboardResponseDto } from './dto/dashboard-energy-response.dto';

@ApiTags('Dashboards')
@Controller('dashboards')
export class DashboardsController {
	constructor(
		private readonly billsDashboardsService: BillsDashboardsService,
	) {}

	@Get('energy')
	@ApiOperation({
		summary: 'List monthly energy dashboard aggregates',
	})
	@ApiQuery({ name: 'customerNumber', required: false, type: String })
	@ApiQuery({ name: 'from', required: false, type: String })
	@ApiQuery({ name: 'to', required: false, type: String })
	@ApiQuery({ name: 'referenceMonth', required: false, type: String })
	@ApiQuery({ name: 'groupBy', required: false, type: String })
	@ApiQuery({ name: 'limit', required: false, type: String })
	@ApiQuery({ name: 'cursor', required: false, type: String })
	@ApiOkResponse({
		description: 'Energy dashboard page result.',
		type: EnergyDashboardResponseDto,
	})
	async energy(
		@Query() query: DashboardQueryDto,
	): Promise<EnergyDashboardResponseDto> {
		const result = await this.billsDashboardsService.getEnergyDashboard(query);
		return EnergyDashboardResponseDto.fromResult(result);
	}

	@Get('finance')
	@ApiOperation({
		summary: 'List monthly finance dashboard aggregates',
	})
	@ApiQuery({ name: 'customerNumber', required: false, type: String })
	@ApiQuery({ name: 'from', required: false, type: String })
	@ApiQuery({ name: 'to', required: false, type: String })
	@ApiQuery({ name: 'referenceMonth', required: false, type: String })
	@ApiQuery({ name: 'groupBy', required: false, type: String })
	@ApiQuery({ name: 'limit', required: false, type: String })
	@ApiQuery({ name: 'cursor', required: false, type: String })
	@ApiOkResponse({
		description: 'Finance dashboard page result.',
		type: FinanceDashboardResponseDto,
	})
	async finance(
		@Query() query: DashboardQueryDto,
	): Promise<FinanceDashboardResponseDto> {
		const result = await this.billsDashboardsService.getFinanceDashboard(query);
		return FinanceDashboardResponseDto.fromResult(result);
	}
}
