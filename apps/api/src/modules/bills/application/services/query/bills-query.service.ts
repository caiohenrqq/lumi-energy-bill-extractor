import { sanitizeLogString } from '@core/logger/log-sanitizer';
import { RequestContextService } from '@core/request-context/request-context.service';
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
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class BillsQueryService {
	constructor(
		@Inject(BILLS_REPOSITORY)
		private readonly billsRepository: BillsRepositoryPort,
		private readonly requestContext: RequestContextService,
		private readonly logger: PinoLogger,
	) {}

	async listLlmAttemptsByBillId(billId: string): Promise<LlmAttemptRecord[]> {
		const requestId = this.requestContext.getRequestId();
		const bill = await this.billsRepository.findById(billId);
		if (!bill) {
			this.logger.warn(
				{
					event: 'bills.attempts.fail',
					requestId,
					billId,
					error: {
						type: 'NotFound',
						code: ERROR_CODES.VALIDATION_ERROR,
						message: 'Bill not found.',
					},
				},
				'Bill not found while listing attempts.',
			);
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Bill not found.',
			});
		}

		const attempts = await this.billsRepository.findLlmAttemptsByBillId(billId);
		this.logger.info(
			{
				event: 'bills.attempts.success',
				requestId,
				billId,
				attemptsCount: attempts.length,
			},
			'Listed LLM attempts.',
		);

		return attempts;
	}

	async listBills(query: RawListBillsQuery): Promise<{
		items: BillListRecord[];
		pageInfo: { nextCursor: string | null; limit: number };
	}> {
		const requestId = this.requestContext.getRequestId();
		const parsedQuery = parseListBillsQuery(query);
		this.logger.info(
			{
				event: 'bills.list.start',
				requestId,
				customerNumber: sanitizeLogString(parsedQuery.customerNumber),
				referenceMonthDate:
					parsedQuery.referenceMonthDate?.toISOString() ?? null,
				fromReferenceMonthDate:
					parsedQuery.fromReferenceMonthDate?.toISOString() ?? null,
				toReferenceMonthDate:
					parsedQuery.toReferenceMonthDate?.toISOString() ?? null,
				limit: parsedQuery.limit,
				hasCursor: parsedQuery.cursor !== null,
			},
			'Listing bills page.',
		);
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

		const response = {
			items: result.items,
			pageInfo: {
				nextCursor: encodeListBillsCursor(result.nextCursor),
				limit: parsedQuery.limit,
			},
		};
		this.logger.info(
			{
				event: 'bills.list.success',
				requestId,
				itemsCount: result.items.length,
				nextCursor: response.pageInfo.nextCursor ? 'present' : 'absent',
			},
			'Bills page listed.',
		);

		return response;
	}
}
