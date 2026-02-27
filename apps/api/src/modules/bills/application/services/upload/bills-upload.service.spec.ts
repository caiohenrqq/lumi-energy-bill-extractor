import { RequestContextService } from '@core/request-context/request-context.service';
import {
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { type BillsStoragePort } from '@modules/bills/application/ports/bills-storage.port';
import { BillsProcessingService } from '@modules/bills/application/services/processing/bills-processing.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { DomainError } from '@shared/domain-error';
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

describe('BillsUploadService', () => {
	let service: BillsUploadService;
	let repository: jest.Mocked<BillsRepositoryPort>;
	let storage: jest.Mocked<BillsStoragePort>;
	let processingService: jest.Mocked<BillsProcessingService>;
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
		storage = {
			savePdf: jest.fn(),
			deletePdf: jest.fn(),
		};
		processingService = {
			processPendingBill: jest.fn(),
		} as unknown as jest.Mocked<BillsProcessingService>;
		requestContext = {
			getRequestId: jest.fn().mockReturnValue('req-test-id'),
			runWithRequestId: jest.fn(),
		} as unknown as jest.Mocked<RequestContextService>;
		logger = {
			info: jest.fn(),
			error: jest.fn(),
			warn: jest.fn(),
		} as unknown as jest.Mocked<PinoLogger>;

		service = new BillsUploadService(
			repository,
			storage,
			processingService,
			requestContext,
			logger,
		);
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
		expect(processingService.processPendingBill).not.toHaveBeenCalled();
		expect(logger.info).toHaveBeenCalledWith(
			expect.objectContaining({ request_id: 'req-test-id' }),
			expect.any(String),
		);
	});

	it('uploads pending bill and delegates processing', async () => {
		repository.findBySha256.mockResolvedValue(null);
		storage.savePdf.mockResolvedValue(undefined);
		const pending = createBillRecord({ id: 'new-id', status: 'PENDING' });
		repository.createPending.mockResolvedValue(pending);
		const processed = createBillRecord({ id: 'new-id', status: 'SUCCESS' });
		processingService.processPendingBill.mockResolvedValue(processed);

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-hello', 'ascii'),
		});

		expect(result).toEqual({ bill: processed, duplicated: false });
		expect(storage.savePdf).toHaveBeenCalledTimes(1);
		expect(processingService.processPendingBill).toHaveBeenCalledWith(
			pending,
			expect.any(Buffer),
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

	it('throws INVALID_FILE_TYPE when file mimetype is not PDF', async () => {
		expect.assertions(5);

		try {
			await service.uploadBill({
				filename: 'bill.txt',
				mimetype: 'text/plain',
				buffer: Buffer.from('plain-text', 'ascii'),
			});
		} catch (error) {
			expect(error).toBeInstanceOf(DomainError);
			expect(error).toMatchObject({
				code: ERROR_CODES.INVALID_FILE_TYPE,
			});
		}

		expect(storage.savePdf).not.toHaveBeenCalled();
		expect(repository.createPending).not.toHaveBeenCalled();
		expect(processingService.processPendingBill).not.toHaveBeenCalled();
	});
});
