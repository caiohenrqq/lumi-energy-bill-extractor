import { AppConfigService } from '@core/config/app/app-config.service';
import { RequestContextService } from '@core/request-context/request-context.service';
import type { BillsLlmExtractorPort } from '@modules/bills/application/ports/bills-llm-extractor.port';
import {
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { BillsProcessingService } from '@modules/bills/application/services/processing/bills-processing.service';
import { BadRequestException } from '@nestjs/common';
import { OPENAI_MODEL, OPENAI_PROVIDER } from '@shared/constants/llm-models';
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

describe('BillsProcessingService', () => {
	let service: BillsProcessingService;
	let repository: jest.Mocked<BillsRepositoryPort>;
	let llmExtractor: jest.Mocked<BillsLlmExtractorPort>;
	let appConfig: AppConfigService;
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
			markProcessingSuccess: jest.fn(),
			markProcessingFailure: jest.fn(),
		};
		llmExtractor = {
			describe: jest.fn().mockReturnValue({
				provider: OPENAI_PROVIDER,
				model: OPENAI_MODEL,
			}),
			extractFromPdf: jest.fn(),
		};
		appConfig = {
			retryLlmIfError: true,
			retryLlmMaxChances: 2,
		} as unknown as AppConfigService;
		requestContext = {
			getRequestId: jest.fn().mockReturnValue('req-test-id'),
			runWithRequestId: jest.fn(),
		} as unknown as jest.Mocked<RequestContextService>;
		logger = {
			info: jest.fn(),
			error: jest.fn(),
			warn: jest.fn(),
		} as unknown as jest.Mocked<PinoLogger>;

		service = new BillsProcessingService(
			repository,
			llmExtractor,
			appConfig,
			requestContext,
			logger,
		);
	});

	it('processes pending bill successfully', async () => {
		repository.createLlmAttempt.mockResolvedValue(undefined);
		const success = createBillRecord({ id: 'new-id', status: 'SUCCESS' });
		repository.markProcessingSuccess.mockResolvedValue(success);
		llmExtractor.extractFromPdf.mockResolvedValue({
			parsed: {
				customer_number: '123',
				reference_month: 'JAN/2026',
				electric_energy: { quantity_kwh: 10, value_brl: 20 },
				sceee_energy_without_icms: { quantity_kwh: 2, value_brl: 3 },
				compensated_energy_gd_i: { quantity_kwh: 1, value_brl: 1 },
				municipal_public_lighting_contribution: { value_brl: 5 },
			},
			raw: '{}',
			usage: { inputTokens: 1, outputTokens: 1 },
			model: OPENAI_MODEL,
			provider: OPENAI_PROVIDER,
		});

		const result = await service.processPendingBill(
			createBillRecord({ id: 'new-id' }),
			Buffer.from('%PDF-ok', 'ascii'),
		);

		expect(result).toEqual(success);
		expect(repository.createLlmAttempt).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'SUCCESS',
				attemptNumber: 1,
				requestId: 'req-test-id',
			}),
		);
		expect(repository.markProcessingSuccess).toHaveBeenCalledWith(
			expect.objectContaining({ billId: 'new-id', energyConsumptionKwh: 12 }),
		);
		expect(logger.info).toHaveBeenCalledWith(
			expect.objectContaining({ request_id: 'req-test-id', billId: 'new-id' }),
			expect.any(String),
		);
	});

	it('retries and succeeds on second attempt', async () => {
		repository.createLlmAttempt.mockResolvedValue(undefined);
		const success = createBillRecord({ id: 'retry-id', status: 'SUCCESS' });
		repository.markProcessingSuccess.mockResolvedValue(success);

		llmExtractor.extractFromPdf
			.mockRejectedValueOnce(
				new BadRequestException({
					code: 'LLM_PROVIDER_ERROR',
					message: 'first fail',
				}),
			)
			.mockResolvedValueOnce({
				parsed: {
					customer_number: '123',
					reference_month: 'JAN/2026',
					electric_energy: { quantity_kwh: 1, value_brl: 1 },
					sceee_energy_without_icms: { quantity_kwh: 1, value_brl: 1 },
					compensated_energy_gd_i: { quantity_kwh: 1, value_brl: 1 },
					municipal_public_lighting_contribution: { value_brl: 1 },
				},
				raw: '{}',
				usage: { inputTokens: 1, outputTokens: 1 },
				model: OPENAI_MODEL,
				provider: OPENAI_PROVIDER,
			});

		const result = await service.processPendingBill(
			createBillRecord({ id: 'retry-id' }),
			Buffer.from('%PDF-retry', 'ascii'),
		);

		expect(result).toEqual(success);
		expect(repository.createLlmAttempt).toHaveBeenCalledTimes(2);
		expect(repository.markProcessingFailure).not.toHaveBeenCalled();
	});

	it('marks failure and throws when all attempts fail', async () => {
		llmExtractor.describe.mockReturnValue({
			provider: 'google-gemini',
			model: 'gemini-2.5-flash',
		});
		repository.createLlmAttempt.mockResolvedValue(undefined);
		repository.markProcessingFailure.mockResolvedValue(
			createBillRecord({ id: 'fail-id', status: 'FAILURE' }),
		);
		llmExtractor.extractFromPdf.mockRejectedValue(
			new BadRequestException({
				code: 'LLM_PROVIDER_ERROR',
				message: 'provider down',
			}),
		);

		await expect(
			service.processPendingBill(
				createBillRecord({ id: 'fail-id' }),
				Buffer.from('%PDF-fail', 'ascii'),
			),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(repository.createLlmAttempt).toHaveBeenCalledTimes(2);
		expect(repository.createLlmAttempt).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				provider: 'google-gemini',
				model: 'gemini-2.5-flash',
				status: 'FAILURE',
			}),
		);
		expect(repository.markProcessingFailure).toHaveBeenCalledWith({
			billId: 'fail-id',
			errorCode: 'LLM_PROVIDER_ERROR',
			errorMessage: 'provider down',
		});
	});

	it('stores raw parsed payload when normalization fails', async () => {
		repository.createLlmAttempt.mockResolvedValue(undefined);
		repository.markProcessingFailure.mockResolvedValue(
			createBillRecord({ id: 'raw-failure', status: 'FAILURE' }),
		);
		llmExtractor.extractFromPdf.mockResolvedValue({
			parsed: {
				customer_number: '123',
				reference_month: 'JAN/2026',
				electric_energy: { quantity_kwh: 10, value_brl: -20 },
				sceee_energy_without_icms: { quantity_kwh: 2, value_brl: 3 },
				compensated_energy_gd_i: { quantity_kwh: 1, value_brl: 1 },
				municipal_public_lighting_contribution: { value_brl: 5 },
			},
			raw: '{}',
			usage: { inputTokens: 10, outputTokens: 20 },
			model: OPENAI_MODEL,
			provider: OPENAI_PROVIDER,
		});

		await expect(
			service.processPendingBill(
				createBillRecord({ id: 'raw-failure' }),
				Buffer.from('%PDF-raw-failure', 'ascii'),
			),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(repository.createLlmAttempt).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'FAILURE',
				rawResponseJson: expect.objectContaining({
					electric_energy: expect.objectContaining({ value_brl: -20 }),
				}),
			}),
		);
	});
});
