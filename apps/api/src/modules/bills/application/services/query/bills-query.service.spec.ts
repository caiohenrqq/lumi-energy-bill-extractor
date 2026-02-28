import { RequestContextService } from '@core/request-context/request-context.service';
import {
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BadRequestException } from '@nestjs/common';
import type { PinoLogger } from 'nestjs-pino';

const createBillRecord = (overrides?: Partial<BillRecord>): BillRecord => ({
	id: 'bill-id',
	sha256: 'hash',
	originalFilename: 'bill.pdf',
	fileSizeBytes: BigInt(8),
	mimeType: 'application/pdf',
	storageKey: 'hash.pdf',
	status: 'PENDING',
	createdAt: new Date('2026-01-01T00:00:00.000Z'),
	updatedAt: new Date('2026-01-01T00:00:00.000Z'),
	...overrides,
});

describe('BillsQueryService', () => {
	let service: BillsQueryService;
	let repository: jest.Mocked<BillsRepositoryPort>;
	let requestContext: jest.Mocked<RequestContextService>;
	let logger: jest.Mocked<PinoLogger>;

	beforeEach(() => {
		repository = {
			findBySha256: jest.fn(),
			findById: jest.fn(),
			findLlmAttemptsByBillId: jest.fn(),
			listBillsPage: jest.fn(),
			listEnergyDashboardPage: jest.fn(),
			listFinanceDashboardPage: jest.fn(),
			createPending: jest.fn(),
			createLlmAttempt: jest.fn(),
			getNextLlmAttemptNumber: jest.fn(),
			markAsPendingForRetry: jest.fn(),
			markProcessingSuccess: jest.fn(),
			markProcessingFailure: jest.fn(),
		};
		requestContext = {
			getRequestId: jest.fn().mockReturnValue('req-test-id'),
			runWithRequestId: jest.fn(),
		} as unknown as jest.Mocked<RequestContextService>;
		logger = {
			info: jest.fn(),
			warn: jest.fn(),
			error: jest.fn(),
		} as unknown as jest.Mocked<PinoLogger>;
		service = new BillsQueryService(repository, requestContext, logger);
	});

	it('throws when listing attempts for missing bill', async () => {
		repository.findById.mockResolvedValue(null);

		await expect(
			service.listLlmAttemptsByBillId('missing'),
		).rejects.toBeInstanceOf(BadRequestException);
		expect(repository.findLlmAttemptsByBillId).not.toHaveBeenCalled();
	});

	it('lists llm attempts for existing bill', async () => {
		repository.findById.mockResolvedValue(createBillRecord({ id: 'bill-1' }));
		repository.findLlmAttemptsByBillId.mockResolvedValue([]);

		const result = await service.listLlmAttemptsByBillId('bill-1');

		expect(result).toEqual([]);
		expect(repository.findLlmAttemptsByBillId).toHaveBeenCalledWith('bill-1');
	});

	it('lists bills and returns encoded pagination cursor', async () => {
		const createdAt = new Date('2026-01-10T00:00:00.000Z');
		repository.listBillsPage.mockResolvedValue({
			items: [],
			nextCursor: { createdAt, id: 'bill-123' },
		});

		const result = await service.listBills({
			customerNumber: '123',
			limit: '10',
		});

		expect(repository.listBillsPage).toHaveBeenCalledWith(
			expect.objectContaining({
				limit: 10,
				filters: expect.objectContaining({ customerNumber: '123' }),
			}),
		);
		expect(result.pageInfo.nextCursor).toBe(
			Buffer.from(`bills|${createdAt.toISOString()}|bill-123`, 'utf8').toString(
				'base64',
			),
		);
	});
});
