import { sanitizeLogString } from '@core/logger/log-sanitizer';
import { RequestContextService } from '@core/request-context/request-context.service';
import {
	BILLS_REPOSITORY,
	type BillsRepositoryPort,
	type EnergyDashboardRecord,
	type FinanceDashboardRecord,
} from '@modules/bills/application/ports/bills-repository.port';
import {
	encodeDashboardCursor,
	parseDashboardQuery,
	type RawDashboardQuery,
} from '@modules/bills/domain/bill-query-filters';

import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class BillsDashboardsService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		private readonly requestContext: RequestContextService,
		private readonly logger: PinoLogger,
	) {}

	async getEnergyDashboard(query: RawDashboardQuery): Promise<{
		items: EnergyDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const requestId = this.requestContext.getRequestId();
		const parsedQuery = parseDashboardQuery(query);
		this.logger.info(
			{
				event: 'bills.dashboard.energy.start',
				requestId,
				dashboardType: 'energy',
				customerNumber: sanitizeLogString(parsedQuery.customerNumber),
				referenceMonthDate:
					parsedQuery.referenceMonthDate?.toISOString() ?? null,
				fromReferenceMonthDate:
					parsedQuery.fromReferenceMonthDate?.toISOString() ?? null,
				toReferenceMonthDate:
					parsedQuery.toReferenceMonthDate?.toISOString() ?? null,
				groupBy: parsedQuery.groupBy,
				limit: parsedQuery.limit,
				hasCursor: parsedQuery.cursor !== null,
			},
			'Listing energy dashboard page.',
		);
		const result = await this.billsRepository.listEnergyDashboardPage({
			filters: {
				customerNumber: parsedQuery.customerNumber,
				referenceMonthDate: parsedQuery.referenceMonthDate,
				fromReferenceMonthDate: parsedQuery.fromReferenceMonthDate,
				toReferenceMonthDate: parsedQuery.toReferenceMonthDate,
			},
			limit: parsedQuery.limit,
			cursor: parsedQuery.cursor,
		});

		const response = {
			items: result.items,
			pageInfo: {
				nextCursor: encodeDashboardCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
		this.logger.info(
			{
				event: 'bills.dashboard.energy.success',
				requestId,
				dashboardType: 'energy',
				itemsCount: response.items.length,
				nextCursor: response.pageInfo.nextCursor ? 'present' : 'absent',
			},
			'Energy dashboard page listed.',
		);
		return response;
	}

	async getFinanceDashboard(query: RawDashboardQuery): Promise<{
		items: FinanceDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const requestId = this.requestContext.getRequestId();
		const parsedQuery = parseDashboardQuery(query);
		this.logger.info(
			{
				event: 'bills.dashboard.finance.start',
				requestId,
				dashboardType: 'finance',
				customerNumber: sanitizeLogString(parsedQuery.customerNumber),
				referenceMonthDate:
					parsedQuery.referenceMonthDate?.toISOString() ?? null,
				fromReferenceMonthDate:
					parsedQuery.fromReferenceMonthDate?.toISOString() ?? null,
				toReferenceMonthDate:
					parsedQuery.toReferenceMonthDate?.toISOString() ?? null,
				groupBy: parsedQuery.groupBy,
				limit: parsedQuery.limit,
				hasCursor: parsedQuery.cursor !== null,
			},
			'Listing finance dashboard page.',
		);
		const result = await this.billsRepository.listFinanceDashboardPage({
			filters: {
				customerNumber: parsedQuery.customerNumber,
				referenceMonthDate: parsedQuery.referenceMonthDate,
				fromReferenceMonthDate: parsedQuery.fromReferenceMonthDate,
				toReferenceMonthDate: parsedQuery.toReferenceMonthDate,
			},
			limit: parsedQuery.limit,
			cursor: parsedQuery.cursor,
		});

		const response = {
			items: result.items,
			pageInfo: {
				nextCursor: encodeDashboardCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
		this.logger.info(
			{
				event: 'bills.dashboard.finance.success',
				requestId,
				dashboardType: 'finance',
				itemsCount: response.items.length,
				nextCursor: response.pageInfo.nextCursor ? 'present' : 'absent',
			},
			'Finance dashboard page listed.',
		);
		return response;
	}
}
