import { RequestContextService } from '@core/request-context/request-context.service';
import type { BillsRepositoryPort } from '@modules/bills/application/ports/bills-repository.port';
import { BillsDashboardsService } from '@modules/bills/application/services/dashboards/bills-dashboards.service';
import { DomainError } from '@shared/domain-error';
import type { PinoLogger } from 'nestjs-pino';

describe('BillsDashboardsService', () => {
	let service: BillsDashboardsService;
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
		service = new BillsDashboardsService(repository, requestContext, logger);
	});

	it('returns energy dashboard with encoded cursor', async () => {
		const referenceMonthDate = new Date('2026-01-01T00:00:00.000Z');
		repository.listEnergyDashboardPage.mockResolvedValue({
			items: [],
			nextCursor: { referenceMonthDate },
		});

		const result = await service.getEnergyDashboard({});

		expect(repository.listEnergyDashboardPage).toHaveBeenCalledWith(
			expect.objectContaining({
				limit: 20,
				filters: expect.any(Object),
			}),
		);
		expect(result.pageInfo.nextCursor).toBe(
			Buffer.from('month|2026-01-01', 'utf8').toString('base64'),
		);
	});

	it('returns finance dashboard with encoded cursor', async () => {
		const referenceMonthDate = new Date('2026-02-01T00:00:00.000Z');
		repository.listFinanceDashboardPage.mockResolvedValue({
			items: [],
			nextCursor: { referenceMonthDate },
		});

		const result = await service.getFinanceDashboard({});

		expect(repository.listFinanceDashboardPage).toHaveBeenCalled();
		expect(result.pageInfo.nextCursor).toBe(
			Buffer.from('month|2026-02-01', 'utf8').toString('base64'),
		);
	});

	it('throws when dashboard query has unsupported groupBy', async () => {
		await expect(
			service.getFinanceDashboard({ groupBy: 'day' }),
		).rejects.toBeInstanceOf(DomainError);
	});
});
