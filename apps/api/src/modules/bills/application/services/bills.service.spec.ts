import {
	type BillRecord,
	type BillsRepositoryPort,
} from '@modules/bills/application/ports/bills-repository.port';
import { type BillsStoragePort } from '@modules/bills/application/ports/bills-storage.port';
import { BillsService } from '@modules/bills/application/services/bills.service';
import { BadRequestException } from '@nestjs/common';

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

	beforeEach(() => {
		repository = {
			findBySha256: jest.fn(),
			createPending: jest.fn(),
		};

		storage = {
			savePdf: jest.fn(),
			deletePdf: jest.fn(),
		};

		service = new BillsService(repository, storage);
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
	});

	it('creates pending bill for valid new PDF upload', async () => {
		repository.findBySha256.mockResolvedValue(null);
		const created = createBillRecord({ id: 'new-id' });
		repository.createPending.mockResolvedValue(created);
		storage.savePdf.mockResolvedValue(undefined);

		const result = await service.uploadBill({
			filename: 'bill.pdf',
			mimetype: 'application/pdf',
			buffer: Buffer.from('%PDF-hello', 'ascii'),
		});

		expect(result).toEqual({ bill: created, duplicated: false });
		expect(storage.savePdf).toHaveBeenCalledWith(
			expect.objectContaining({
				storageKey: expect.stringContaining('.pdf'),
				content: expect.any(Buffer),
			}),
		);
		expect(repository.createPending).toHaveBeenCalledTimes(1);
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
});
