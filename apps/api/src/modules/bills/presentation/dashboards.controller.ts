import { BillsDashboardsService } from '@modules/bills/application/services/dashboards/bills-dashboards.service';
import { FinanceDashboardResponseDto } from '@modules/bills/presentation/dto/dashboard-finance-response.dto';
import type { DashboardQueryDto } from '@modules/bills/presentation/dto/dashboard-query.dto';
import { Controller, Get, Query } from '@nestjs/common';
import { EnergyDashboardResponseDto } from './dto/dashboard-energy-response.dto';

@Controller('dashboards')
export class DashboardsController {
	constructor(
		private readonly billsDashboardsService: BillsDashboardsService,
	) {}

	@Get('energy')
	async energy(
		@Query() query: DashboardQueryDto,
	): Promise<EnergyDashboardResponseDto> {
		const result = await this.billsDashboardsService.getEnergyDashboard(query);
		return EnergyDashboardResponseDto.fromResult(result);
	}

	@Get('finance')
	async finance(
		@Query() query: DashboardQueryDto,
	): Promise<FinanceDashboardResponseDto> {
		const result = await this.billsDashboardsService.getFinanceDashboard(query);
		return FinanceDashboardResponseDto.fromResult(result);
	}
}
