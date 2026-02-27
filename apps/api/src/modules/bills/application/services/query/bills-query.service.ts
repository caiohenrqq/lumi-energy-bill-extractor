import {
	BILLS_REPOSITORY,
	type BillListRecord,
	type BillsRepositoryPort,
	type LlmAttemptRecord,
} from '@modules/bills/application/ports/bills-repository.port';
import {
	encodeListBillsCursor,
	parseListBillsQuery,
	type RawListBillsQuery,
} from '@modules/bills/domain/bill-query-filters';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';

@Injectable()
export class BillsQueryService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
	) {}

	async listLlmAttemptsByBillId(billId: string): Promise<LlmAttemptRecord[]> {
		const bill = await this.billsRepository.findById(billId);
		if (!bill) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill not found.',
			});
		}

		return this.billsRepository.findLlmAttemptsByBillId(billId);
	}

	async listBills(query: RawListBillsQuery): Promise<{
		items: BillListRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const parsedQuery = parseListBillsQuery(query);
		const result = await this.billsRepository.listBillsPage({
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
				nextCursor: encodeListBillsCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
	}
}
