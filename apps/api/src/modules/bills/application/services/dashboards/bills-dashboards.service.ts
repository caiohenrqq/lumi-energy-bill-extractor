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

@Injectable()
export class BillsDashboardsService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
	) {}

	async getEnergyDashboard(query: RawDashboardQuery): Promise<{
		items: EnergyDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const parsedQuery = parseDashboardQuery(query);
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

		return {
			items: result.items,
			pageInfo: {
				nextCursor: encodeDashboardCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
	}

	async getFinanceDashboard(query: RawDashboardQuery): Promise<{
		items: FinanceDashboardRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const parsedQuery = parseDashboardQuery(query);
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

		return {
			items: result.items,
			pageInfo: {
				nextCursor: encodeDashboardCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
	}
}
