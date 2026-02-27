import { AppConfigService } from '@core/config/app/app-config.service';
import type { BillsLlmExtractorPort } from '@modules/bills/application/ports/bills-llm-extractor.port';
import {
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { type BillsStoragePort } from '@modules/bills/application/ports/bills-storage.port';
import { BillsService } from '@modules/bills/application/services/bills.service';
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

describe('BillsService', () => {
	let service: BillsService;
	let repository: jest.Mocked<BillsRepositoryPort>;
	let storage: jest.Mocked<BillsStoragePort>;
	let llmExtractor: jest.Mocked<BillsLlmExtractorPort>;
	let appConfig: AppConfigService;
	let logger: jest.Mocked<PinoLogger>;

	beforeEach(() => {
		repository = {
			findBySha256: jest.fn(),
			findById: jest.fn(),
			findLlmAttemptsByBillId: jest.fn(),
			createPending: jest.fn(),
			createLlmAttempt: jest.fn(),
			markProcessingSuccess: jest.fn(),
			markProcessingFailure: jest.fn(),
		};

		storage = {
			savePdf: jest.fn(),
			deletePdf: jest.fn(),
		};

		llmExtractor = {
			describe: jest.fn().mockReturnValue({
				provider: 'openai',
				model: 'gpt-4.1',
			}),
			extractFromPdf: jest.fn(),
		};

		appConfig = {
			retryLlmIfError: true,
			retryLlmMaxChances: 2,
		} as unknown as AppConfigService;

		logger = {
			error: jest.fn(),
			warn: jest.fn(),
		} as unknown as jest.Mocked<PinoLogger>;

		service = new BillsService(
			repository,
			storage,
			llmExtractor,
			appConfig,
			logger,
		);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it('returns existing bill when upload is duplicated by sha256', async () => {
		const existing = createBillRecord({ id: 'existing-id' });
		repository.findBySha256.mockResolvedValue(existing);

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-1234', 'ascii'),
		});

		expect(result).toEqual({ bill: existing, duplicated: true });
		expect(repository.createPending).not.toHaveBeenCalled();
		expect(storage.savePdf).not.toHaveBeenCalled();
		expect(llmExtractor.extractFromPdf).not.toHaveBeenCalled();
	});

	it('creates success bill for valid new PDF upload', async () => {
		repository.findBySha256.mockResolvedValue(null);
		const created = createBillRecord({ id: 'new-id' });
		repository.createPending.mockResolvedValue(created);
		repository.createLlmAttempt.mockResolvedValue(undefined);
		const success = createBillRecord({
			id: 'new-id',
			status: 'SUCCESS',
		});
		repository.markProcessingSuccess.mockResolvedValue(success);
		storage.savePdf.mockResolvedValue(undefined);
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
			model: 'gpt-4.1',
			provider: 'openai',
		});

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-hello', 'ascii'),
		});

		expect(result).toEqual({ bill: success, duplicated: false });
		expect(storage.savePdf).toHaveBeenCalledWith(
			expect.objectContaining({
				storageKey: expect.stringContaining('.pdf'),
				content: expect.any(Buffer),
			}),
		);
		expect(repository.createPending).toHaveBeenCalledTimes(1);
		expect(repository.createLlmAttempt).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'SUCCESS',
				attemptNumber: 1,
			}),
		);
		expect(repository.markProcessingSuccess).toHaveBeenCalledWith(
			expect.objectContaining({
				billId: 'new-id',
				energyConsumptionKwh: 12,
				compensatedEnergyKwh: 1,
				totalAmountWithoutGdBrl: 28,
				gdSavingsBrl: 1,
			}),
		);
	});

	it('cleans up storage if repository fails after upload', async () => {
		repository.findBySha256.mockResolvedValue(null);
		storage.savePdf.mockResolvedValue(undefined);
		repository.createPending.mockRejectedValue(new Error('DB failure'));
		storage.deletePdf.mockResolvedValue(undefined);

		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.from('%PDF-fail', 'ascii'),
			}),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(storage.savePdf).toHaveBeenCalled();
		expect(storage.deletePdf).toHaveBeenCalled();
	});

	it('throws bad request when file signature is not a PDF', async () => {
		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.from('NOTPDF', 'ascii'),
			}),
		).rejects.toBeInstanceOf(BadRequestException);
	});

	it('throws bad request when file is empty', async () => {
		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.alloc(0),
			}),
		).rejects.toBeInstanceOf(BadRequestException);
	});

	it('handles race condition by returning existing bill after create conflict', async () => {
		const duplicated = createBillRecord({ id: 'dup-id' });
		repository.findBySha256
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce(duplicated);
		repository.createPending.mockRejectedValue(new Error('unique conflict'));
		storage.savePdf.mockResolvedValue(undefined);
		storage.deletePdf.mockResolvedValue(undefined);

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-race', 'ascii'),
		});

		expect(result).toEqual({ bill: duplicated, duplicated: true });
		expect(storage.deletePdf).toHaveBeenCalled();
	});

	it('retries and succeeds on second attempt when first attempt fails', async () => {
		repository.findBySha256.mockResolvedValue(null);
		const created = createBillRecord({ id: 'retry-id' });
		repository.createPending.mockResolvedValue(created);
		repository.createLlmAttempt.mockResolvedValue(undefined);
		const success = createBillRecord({
			id: 'retry-id',
			status: 'SUCCESS',
		});
		repository.markProcessingSuccess.mockResolvedValue(success);
		storage.savePdf.mockResolvedValue(undefined);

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
				model: 'gpt-4.1',
				provider: 'openai',
			});

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-retry', 'ascii'),
		});

		expect(result).toEqual({ bill: success, duplicated: false });
		expect(repository.createLlmAttempt).toHaveBeenCalledTimes(2);
		expect(repository.markProcessingSuccess).toHaveBeenCalledWith(
			expect.objectContaining({
				billId: 'retry-id',
				energyConsumptionKwh: 2,
				compensatedEnergyKwh: 1,
				totalAmountWithoutGdBrl: 3,
				gdSavingsBrl: 1,
			}),
		);
		expect(repository.markProcessingFailure).not.toHaveBeenCalled();
	});

	it('marks failure and throws when all attempts fail', async () => {
		llmExtractor.describe.mockReturnValue({
			provider: 'google-gemini',
			model: 'gemini-2.5-flash',
		});

		repository.findBySha256.mockResolvedValue(null);
		const created = createBillRecord({ id: 'failure-id' });
		repository.createPending.mockResolvedValue(created);
		repository.createLlmAttempt.mockResolvedValue(undefined);
		repository.markProcessingFailure.mockResolvedValue(
			createBillRecord({
				id: 'failure-id',
				status: 'FAILURE',
			}),
		);
		storage.savePdf.mockResolvedValue(undefined);
		llmExtractor.extractFromPdf.mockRejectedValue(
			new BadRequestException({
				code: 'LLM_PROVIDER_ERROR',
				message: 'provider down',
			}),
		);

		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.from('%PDF-failure', 'ascii'),
			}),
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
			billId: 'failure-id',
			errorCode: 'LLM_PROVIDER_ERROR',
			errorMessage: 'provider down',
		});
		expect(storage.deletePdf).not.toHaveBeenCalled();
	});

	it('does not return duplicated when processing fails after bill creation', async () => {
		const persisted = createBillRecord({
			id: 'persisted-id',
			status: 'FAILURE',
		});
		repository.findBySha256
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce(persisted);
		repository.createPending.mockResolvedValue(
			createBillRecord({ id: 'persisted-id' }),
		);
		repository.createLlmAttempt.mockResolvedValue(undefined);
		repository.markProcessingFailure.mockResolvedValue(persisted);
		storage.savePdf.mockResolvedValue(undefined);
		llmExtractor.extractFromPdf.mockRejectedValue(
			new BadRequestException({
				code: 'LLM_PROVIDER_ERROR',
				message: 'provider down',
			}),
		);

		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.from('%PDF-failure-duplicate', 'ascii'),
			}),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(storage.deletePdf).not.toHaveBeenCalled();
	});

	it('stores raw parsed response on validation failure attempt', async () => {
		repository.findBySha256.mockResolvedValue(null);
		const created = createBillRecord({ id: 'raw-failure-id' });
		repository.createPending.mockResolvedValue(created);
		repository.createLlmAttempt.mockResolvedValue(undefined);
		repository.markProcessingFailure.mockResolvedValue(
			createBillRecord({
				id: 'raw-failure-id',
				status: 'FAILURE',
			}),
		);
		storage.savePdf.mockResolvedValue(undefined);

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
			model: 'gpt-4.1',
			provider: 'openai',
		});

		await expect(
			service.uploadBill({
				filename: 'bill.pdf',
				mimetype: 'application/pdf',
				buffer: Buffer.from('%PDF-raw-failure', 'ascii'),
			}),
		).rejects.toBeInstanceOf(BadRequestException);

		expect(repository.createLlmAttempt).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'FAILURE',
				rawResponseJson: expect.objectContaining({
					customer_number: '123',
					electric_energy: expect.objectContaining({
						value_brl: -20,
					}),
				}),
			}),
		);
	});
});
