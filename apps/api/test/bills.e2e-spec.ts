import { AppConfigService } from '@core/config/app/app-config.service';
import { PrismaService } from '@core/database/prisma.service';
import multipart from '@fastify/multipart';
import { BillsDashboardsService } from '@modules/bills/application/services/dashboards/bills-dashboards.service';
import { BillsQueryService } from '@modules/bills/application/services/query/bills-query.service';
import { BillsUploadService } from '@modules/bills/application/services/upload/bills-upload.service';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from './../src/app.module';

const buildMultipartBody = (input: {
	fieldName: string;
	fileName: string;
	mimeType: string;
	content: Buffer;
	boundary: string;
}): Buffer => {
	const header = Buffer.from(
		`--${input.boundary}\r\n` +
			`Content-Disposition: form-data; name="${input.fieldName}"; filename="${input.fileName}"\r\n` +
			`Content-Type: ${input.mimeType}\r\n\r\n`,
	);
	const footer = Buffer.from(`\r\n--${input.boundary}--\r\n`);
	return Buffer.concat([header, input.content, footer]);
};

describe('Bills (e2e)', () => {
	let app: NestFastifyApplication;
	let uploadFileSizeLimitBytes: number;
	const uploadBillMock = jest.fn();
	const listBillsMock = jest.fn();
	const getEnergyDashboardMock = jest.fn();
	const getFinanceDashboardMock = jest.fn();

	beforeEach(async () => {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(PrismaService)
			.useValue({})
			.overrideProvider(BillsUploadService)
			.useValue({
				uploadBill: uploadBillMock,
			})
			.overrideProvider(BillsQueryService)
			.useValue({
				listBills: listBillsMock,
				listLlmAttemptsByBillId: jest.fn(),
			})
			.overrideProvider(BillsDashboardsService)
			.useValue({
				getEnergyDashboard: getEnergyDashboardMock,
				getFinanceDashboard: getFinanceDashboardMock,
			})
			.compile();

		app = moduleFixture.createNestApplication<NestFastifyApplication>(
			new FastifyAdapter(),
		);
		uploadFileSizeLimitBytes =
			app.get(AppConfigService).uploadFileSizeLimitBytes;
		await app.register(multipart, {
			limits: { fileSize: uploadFileSizeLimitBytes },
		});
		app.setGlobalPrefix('api');
		await app.init();
		await app.getHttpAdapter().getInstance().ready();
	});

	afterEach(async () => {
		uploadBillMock.mockReset();
		listBillsMock.mockReset();
		getEnergyDashboardMock.mockReset();
		getFinanceDashboardMock.mockReset();
		if (app) await app.close();
	});

	it('POST /api/bills uploads valid pdf file and returns response', async () => {
		uploadBillMock.mockResolvedValue({
			duplicated: false,
			bill: {
				id: 'bill-1',
				status: 'PENDING',
				sha256: 'hash',
				originalFilename: 'invoice.pdf',
				fileSizeBytes: BigInt(9),
				mimeType: 'application/pdf',
				storageKey: 'hash.pdf',
				createdAt: new Date('2026-01-01T00:00:00.000Z'),
				updatedAt: new Date('2026-01-01T00:00:00.000Z'),
			},
		});

		const boundary = 'test-boundary';
		const body = buildMultipartBody({
			fieldName: 'file',
			fileName: 'invoice.pdf',
			mimeType: 'application/pdf',
			content: Buffer.from('%PDF-test', 'ascii'),
			boundary,
		});

		const response = await app.inject({
			method: 'POST',
			url: '/api/bills',
			payload: body,
			headers: {
				'content-type': `multipart/form-data; boundary=${boundary}`,
			},
		});

		expect(response.statusCode).toBe(201);
		expect(response.json()).toMatchObject({
			id: 'bill-1',
			status: 'PENDING',
			duplicated: false,
			fileSizeBytes: '9',
		});
		expect(response.headers['x-request-id']).toBeDefined();
		expect(uploadBillMock).toHaveBeenCalledTimes(1);
	});

	it('echoes incoming x-request-id header', async () => {
		listBillsMock.mockResolvedValue({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});

		const response = await app.inject({
			method: 'GET',
			url: '/api/bills?limit=20',
			headers: {
				'x-request-id': 'client-request-id',
			},
		});

		expect(response.statusCode).toBe(200);
		expect(response.headers['x-request-id']).toBe('client-request-id');
	});

	it('POST /api/bills returns 400 when multipart field is not file', async () => {
		const boundary = 'test-boundary-invalid';
		const body = buildMultipartBody({
			fieldName: 'document',
			fileName: 'invoice.pdf',
			mimeType: 'application/pdf',
			content: Buffer.from('%PDF-test', 'ascii'),
			boundary,
		});

		const response = await app.inject({
			method: 'POST',
			url: '/api/bills',
			payload: body,
			headers: {
				'content-type': `multipart/form-data; boundary=${boundary}`,
			},
		});

		expect(response.statusCode).toBe(400);
		expect(uploadBillMock).not.toHaveBeenCalled();
	});

	it('POST /api/bills returns 413 for oversized payload', async () => {
		const boundary = 'test-boundary-oversized';
		const body = buildMultipartBody({
			fieldName: 'file',
			fileName: 'large.pdf',
			mimeType: 'application/pdf',
			content: Buffer.alloc(uploadFileSizeLimitBytes + 1, 'a'),
			boundary,
		});

		const response = await app.inject({
			method: 'POST',
			url: '/api/bills',
			payload: body,
			headers: {
				'content-type': `multipart/form-data; boundary=${boundary}`,
			},
		});

		expect(response.statusCode).toBe(413);
		expect(uploadBillMock).not.toHaveBeenCalled();
	});

	it('GET /api/bills returns paged list payload', async () => {
		listBillsMock.mockResolvedValue({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});

		const response = await app.inject({
			method: 'GET',
			url: '/api/bills?limit=20',
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});
		expect(listBillsMock).toHaveBeenCalledWith(
			expect.objectContaining({ limit: '20' }),
		);
	});

	it('GET /api/dashboards/energy returns paged dashboard payload', async () => {
		getEnergyDashboardMock.mockResolvedValue({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});

		const response = await app.inject({
			method: 'GET',
			url: '/api/dashboards/energy',
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});
	});

	it('GET /api/dashboards/finance returns paged dashboard payload', async () => {
		getFinanceDashboardMock.mockResolvedValue({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});

		const response = await app.inject({
			method: 'GET',
			url: '/api/dashboards/finance',
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({
			items: [],
			pageInfo: { nextCursor: null, limit: 20 },
		});
	});
});
