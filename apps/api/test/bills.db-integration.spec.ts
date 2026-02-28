import { createHash, randomUUID } from 'node:crypto';
import { AppConfigService } from '@core/config/app/app-config.service';
import { PrismaService } from '@core/database/prisma.service';
import multipart from '@fastify/multipart';
import {
	BILLS_LLM_EXTRACTOR,
	type BillLlmExtractionResult,
} from '@modules/bills/application/ports/bills-llm-extractor.port';
import type { DynamicModule, ForwardReference, Type } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { OPENAI_MODEL, OPENAI_PROVIDER } from '@shared/constants/llm-models';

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

const buildExtraction = (input: {
	customerNumber: string;
	referenceMonth: string;
	electricEnergy: { quantityKwh: number; valueBrl: number };
	sceeeEnergyWithoutIcms: { quantityKwh: number; valueBrl: number };
	compensatedEnergyGdI: { quantityKwh: number; valueBrl: number };
	municipalPublicLightingContribution: { valueBrl: number };
}): BillLlmExtractionResult => ({
	parsed: {
		customer_number: input.customerNumber,
		reference_month: input.referenceMonth,
		electric_energy: {
			quantity_kwh: input.electricEnergy.quantityKwh,
			value_brl: input.electricEnergy.valueBrl,
		},
		sceee_energy_without_icms: {
			quantity_kwh: input.sceeeEnergyWithoutIcms.quantityKwh,
			value_brl: input.sceeeEnergyWithoutIcms.valueBrl,
		},
		compensated_energy_gd_i: {
			quantity_kwh: input.compensatedEnergyGdI.quantityKwh,
			value_brl: input.compensatedEnergyGdI.valueBrl,
		},
		municipal_public_lighting_contribution: {
			value_brl: input.municipalPublicLightingContribution.valueBrl,
		},
	},
	raw: '{}',
	usage: { inputTokens: 10, outputTokens: 20 },
	model: OPENAI_MODEL,
	provider: OPENAI_PROVIDER,
});

type NestModuleImport =
	| Type<unknown>
	| DynamicModule
	| Promise<DynamicModule>
	| ForwardReference;

describe('Bills DB integration (e2e)', () => {
	let app: NestFastifyApplication;
	let prisma: PrismaService;
	let uploadFileSizeLimitBytes: number;

	const extractionByPayload = new Map<string, BillLlmExtractionResult>();
	const errorByPayload = new Map<string, Error>();
	const llmExtractorMock = {
		describe: jest.fn(() => ({
			provider: OPENAI_PROVIDER,
			model: OPENAI_MODEL,
		})),
		extractFromPdf: jest.fn(
			async (input: { pdf: Buffer }): Promise<BillLlmExtractionResult> => {
				const payloadKey = input.pdf.toString('utf8');
				const extractionError = errorByPayload.get(payloadKey);
				if (extractionError) {
					throw extractionError;
				}
				const extraction = extractionByPayload.get(payloadKey);
				if (!extraction) {
					throw new Error(`Missing mock extraction for payload: ${payloadKey}`);
				}
				return extraction;
			},
		),
	};

	const uploadPdf = async (input: {
		payload: string;
		fileName: string;
	}): Promise<{ statusCode: number; body: Record<string, unknown> }> => {
		const boundary = `test-boundary-${randomUUID()}`;
		const body = buildMultipartBody({
			fieldName: 'file',
			fileName: input.fileName,
			mimeType: 'application/pdf',
			content: Buffer.from(input.payload, 'utf8'),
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

		return {
			statusCode: response.statusCode,
			body: response.json() as Record<string, unknown>,
		};
	};

	const retryBillById = async (input: {
		billId: string;
		confirm: boolean;
	}): Promise<{ statusCode: number; body: Record<string, unknown> }> => {
		const response = await app.inject({
			method: 'POST',
			url: `/api/bills/${input.billId}/retry`,
			payload: {
				confirm: input.confirm,
			},
		});

		return {
			statusCode: response.statusCode,
			body: response.json() as Record<string, unknown>,
		};
	};

	beforeAll(async () => {
		const { AppModule } = require('./../src/app.module') as {
			AppModule: NestModuleImport;
		};

		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(BILLS_LLM_EXTRACTOR)
			.useValue(llmExtractorMock)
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
		prisma = app.get(PrismaService);
	});

	beforeEach(async () => {
		extractionByPayload.clear();
		errorByPayload.clear();
		llmExtractorMock.describe.mockClear();
		llmExtractorMock.extractFromPdf.mockClear();
		await prisma.llmAttempt.deleteMany();
		await prisma.bill.deleteMany();
	});

	afterAll(async () => {
		if (prisma) {
			await prisma.llmAttempt.deleteMany();
			await prisma.bill.deleteMany();
		}
		if (app) await app.close();
	});

	it('POST /api/bills persists success and is idempotent by sha256', async () => {
		const payload = '%PDF-bill-a';
		extractionByPayload.set(
			payload,
			buildExtraction({
				customerNumber: 'CUST-1',
				referenceMonth: 'JAN/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);

		const first = await uploadPdf({ payload, fileName: 'bill-a.pdf' });
		const second = await uploadPdf({
			payload,
			fileName: 'bill-a-duplicate.pdf',
		});

		expect(first.statusCode).toBe(201);
		expect(first.body).toMatchObject({
			status: 'SUCCESS',
			duplicated: false,
		});
		expect(second.statusCode).toBe(201);
		expect(second.body).toMatchObject({
			id: first.body.id,
			status: 'SUCCESS',
			duplicated: true,
		});

		expect(await prisma.bill.count()).toBe(1);
		expect(await prisma.llmAttempt.count()).toBe(1);
	});

	it('GET /api/bills supports filters and stable cursor pagination', async () => {
		const payloadA = '%PDF-bill-filter-a';
		const payloadB = '%PDF-bill-filter-b';
		const payloadC = '%PDF-bill-filter-c';
		extractionByPayload.set(
			payloadA,
			buildExtraction({
				customerNumber: 'CUST-1',
				referenceMonth: 'JAN/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);
		extractionByPayload.set(
			payloadB,
			buildExtraction({
				customerNumber: 'CUST-1',
				referenceMonth: 'FEB/2026',
				electricEnergy: { quantityKwh: 20, valueBrl: 30 },
				sceeeEnergyWithoutIcms: { quantityKwh: 1, valueBrl: 4 },
				compensatedEnergyGdI: { quantityKwh: 2, valueBrl: 2 },
				municipalPublicLightingContribution: { valueBrl: 6 },
			}),
		);
		extractionByPayload.set(
			payloadC,
			buildExtraction({
				customerNumber: 'CUST-2',
				referenceMonth: 'FEB/2026',
				electricEnergy: { quantityKwh: 7, valueBrl: 9 },
				sceeeEnergyWithoutIcms: { quantityKwh: 3, valueBrl: 1 },
				compensatedEnergyGdI: { quantityKwh: 4, valueBrl: 8 },
				municipalPublicLightingContribution: { valueBrl: 2 },
			}),
		);

		await uploadPdf({ payload: payloadA, fileName: 'bill-a.pdf' });
		await uploadPdf({ payload: payloadB, fileName: 'bill-b.pdf' });
		await uploadPdf({ payload: payloadC, fileName: 'bill-c.pdf' });

		const filteredByRange = await app.inject({
			method: 'GET',
			url: '/api/bills?customerNumber=CUST-1&from=2026-01&to=2026-02&limit=10',
		});
		const filteredByRangeBody = filteredByRange.json() as {
			items: Array<Record<string, unknown>>;
		};
		expect(filteredByRange.statusCode).toBe(200);
		expect(filteredByRangeBody.items).toHaveLength(2);
		expect(filteredByRangeBody.items).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					customerNumber: 'CUST-1',
					referenceMonthDate: '2026-01-01',
				}),
				expect.objectContaining({
					customerNumber: 'CUST-1',
					referenceMonthDate: '2026-02-01',
				}),
			]),
		);

		const filteredByExactMonth = await app.inject({
			method: 'GET',
			url: '/api/bills?customerNumber=CUST-1&referenceMonth=FEB/2026&limit=10',
		});
		const filteredByExactMonthBody = filteredByExactMonth.json() as {
			items: Array<Record<string, unknown>>;
		};
		expect(filteredByExactMonth.statusCode).toBe(200);
		expect(filteredByExactMonthBody.items).toHaveLength(1);
		expect(filteredByExactMonthBody.items[0]).toMatchObject({
			customerNumber: 'CUST-1',
			referenceMonthDate: '2026-02-01',
		});

		const pageOne = await app.inject({
			method: 'GET',
			url: '/api/bills?limit=1',
		});
		const pageOneBody = pageOne.json() as {
			items: Array<Record<string, unknown>>;
			pageInfo: { nextCursor: string | null };
		};
		expect(pageOne.statusCode).toBe(200);
		expect(pageOneBody.items).toHaveLength(1);
		expect(pageOneBody.pageInfo.nextCursor).not.toBeNull();

		const pageTwo = await app.inject({
			method: 'GET',
			url: `/api/bills?limit=1&cursor=${pageOneBody.pageInfo.nextCursor}`,
		});
		const pageTwoBody = pageTwo.json() as {
			items: Array<Record<string, unknown>>;
		};
		expect(pageTwo.statusCode).toBe(200);
		expect(pageTwoBody.items).toHaveLength(1);
		expect(pageTwoBody.items[0].id).not.toBe(pageOneBody.items[0].id);
	});

	it('POST /api/bills persists provider failure with attempt metadata', async () => {
		const payload = '%PDF-bill-provider-failure';
		errorByPayload.set(
			payload,
			new BadRequestException({
				code: ERROR_CODES.LLM_PROVIDER_ERROR,
				message: 'provider down',
			}),
		);

		const response = await uploadPdf({
			payload,
			fileName: 'bill-provider-failure.pdf',
		});

		expect(response.statusCode).toBe(400);
		expect(response.body).toMatchObject({
			code: ERROR_CODES.LLM_PROVIDER_ERROR,
			message: 'provider down',
		});

		const persistedBill = await prisma.bill.findFirstOrThrow();
		expect(persistedBill.status).toBe('FAILURE');
		expect(persistedBill.lastErrorCode).toBe(ERROR_CODES.LLM_PROVIDER_ERROR);
		expect(persistedBill.lastErrorMessage).toBe('provider down');

		const attempts = await prisma.llmAttempt.findMany();
		expect(attempts).toHaveLength(1);
		expect(attempts[0]).toMatchObject({
			status: 'FAILURE',
			errorCode: ERROR_CODES.LLM_PROVIDER_ERROR,
			errorMessage: 'provider down',
			provider: OPENAI_PROVIDER,
			model: OPENAI_MODEL,
		});
		expect(attempts[0].rawResponseJson).toBeNull();
	});

	it('POST /api/bills persists invalid-shape failure with raw payload metadata', async () => {
		const payload = '%PDF-bill-invalid-shape';
		extractionByPayload.set(payload, {
			parsed: {
				customer_number: 'CUST-X',
				reference_month: null,
				electric_energy: { quantity_kwh: 10, value_brl: 20 },
				sceee_energy_without_icms: { quantity_kwh: 2, value_brl: 3 },
				compensated_energy_gd_i: { quantity_kwh: 1, value_brl: 1 },
				municipal_public_lighting_contribution: { value_brl: 5 },
			},
			raw: '{}',
			usage: { inputTokens: 10, outputTokens: 20 },
			model: OPENAI_MODEL,
			provider: OPENAI_PROVIDER,
		});

		const response = await uploadPdf({
			payload,
			fileName: 'bill-invalid-shape.pdf',
		});

		expect(response.statusCode).toBe(400);
		expect(response.body).toMatchObject({
			code: ERROR_CODES.LLM_INVALID_RESPONSE,
			message: 'reference_month is required.',
		});

		const persistedBill = await prisma.bill.findFirstOrThrow();
		expect(persistedBill.status).toBe('FAILURE');
		expect(persistedBill.lastErrorCode).toBe(ERROR_CODES.LLM_INVALID_RESPONSE);
		expect(persistedBill.lastErrorMessage).toBe('reference_month is required.');

		const attempts = await prisma.llmAttempt.findMany();
		expect(attempts).toHaveLength(1);
		expect(attempts[0]).toMatchObject({
			status: 'FAILURE',
			errorCode: ERROR_CODES.LLM_INVALID_RESPONSE,
			errorMessage: 'reference_month is required.',
			provider: OPENAI_PROVIDER,
			model: OPENAI_MODEL,
		});
		expect(attempts[0].rawResponseJson).toMatchObject({
			reference_month: null,
		});
	});

	it('POST /api/bills retries failed duplicate and appends attempt number', async () => {
		const payload = '%PDF-bill-failure-then-retry';
		errorByPayload.set(
			payload,
			new BadRequestException({
				code: ERROR_CODES.LLM_PROVIDER_ERROR,
				message: 'provider down',
			}),
		);

		const first = await uploadPdf({
			payload,
			fileName: 'bill-first-fail.pdf',
		});
		expect(first.statusCode).toBe(400);

		errorByPayload.delete(payload);
		extractionByPayload.set(
			payload,
			buildExtraction({
				customerNumber: 'CUST-RETRY',
				referenceMonth: 'MAR/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);

		const second = await uploadPdf({
			payload,
			fileName: 'bill-second-retry.pdf',
		});
		expect(second.statusCode).toBe(201);
		expect(second.body).toMatchObject({
			duplicated: false,
			status: 'SUCCESS',
		});

		const bill = await prisma.bill.findFirstOrThrow();
		expect(bill.status).toBe('SUCCESS');
		const attempts = await prisma.llmAttempt.findMany({
			orderBy: { attemptNumber: 'asc' },
		});
		expect(attempts).toHaveLength(2);
		expect(attempts.map((attempt) => attempt.attemptNumber)).toEqual([1, 2]);
	});

	it('POST /api/bills rejects duplicate when existing bill is pending', async () => {
		const payload = '%PDF-pending-duplicate';
		const sha256 = createHash('sha256')
			.update(Buffer.from(payload, 'utf8'))
			.digest('hex');

		await prisma.bill.create({
			data: {
				sha256,
				originalFilename: 'pending.pdf',
				fileSizeBytes: BigInt(12),
				mimeType: 'application/pdf',
				storageKey: `${sha256}.pdf`,
				status: 'PENDING',
			},
		});

		const response = await uploadPdf({
			payload,
			fileName: 'pending-duplicate.pdf',
		});
		expect(response.statusCode).toBe(400);
		expect(response.body).toMatchObject({
			code: ERROR_CODES.VALIDATION_ERROR,
			message: 'Bill is already pending processing.',
		});
	});

	it('POST /api/bills/:id/retry force retries SUCCESS bill and appends attempt number', async () => {
		const payload = '%PDF-bill-force-retry-success';
		extractionByPayload.set(
			payload,
			buildExtraction({
				customerNumber: 'CUST-FORCE',
				referenceMonth: 'APR/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);

		const first = await uploadPdf({
			payload,
			fileName: 'force-success-first.pdf',
		});
		expect(first.statusCode).toBe(201);

		const retry = await retryBillById({
			billId: first.body.id as string,
			confirm: true,
		});
		expect(retry.statusCode).toBe(201);
		expect(retry.body).toMatchObject({
			id: first.body.id,
			duplicated: false,
		});

		const attempts = await prisma.llmAttempt.findMany({
			where: { billId: first.body.id as string },
			orderBy: { attemptNumber: 'asc' },
		});
		expect(attempts.map((attempt) => attempt.attemptNumber)).toEqual([1, 2]);
	});

	it('POST /api/bills/:id/retry rejects pending bill', async () => {
		const pending = await prisma.bill.create({
			data: {
				sha256:
					'c59f8b2bd7cb036fce77dbf4620059ef3812f295f2604c289f1f5447f0dd06a8',
				originalFilename: 'pending-retry.pdf',
				fileSizeBytes: BigInt(8),
				mimeType: 'application/pdf',
				storageKey:
					'c59f8b2bd7cb036fce77dbf4620059ef3812f295f2604c289f1f5447f0dd06a8.pdf',
				status: 'PENDING',
			},
		});

		const response = await retryBillById({
			billId: pending.id,
			confirm: true,
		});
		expect(response.statusCode).toBe(400);
		expect(response.body).toMatchObject({
			code: ERROR_CODES.VALIDATION_ERROR,
			message: 'Bill is already pending processing.',
		});
	});

	it('POST /api/bills/:id/retry requires confirm=true', async () => {
		const payload = '%PDF-bill-force-confirm';
		extractionByPayload.set(
			payload,
			buildExtraction({
				customerNumber: 'CUST-CONFIRM',
				referenceMonth: 'MAY/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);
		const first = await uploadPdf({
			payload,
			fileName: 'force-confirm-first.pdf',
		});
		expect(first.statusCode).toBe(201);

		const retry = await retryBillById({
			billId: first.body.id as string,
			confirm: false,
		});
		expect(retry.statusCode).toBe(400);
		expect(retry.body).toMatchObject({
			code: ERROR_CODES.VALIDATION_ERROR,
			message: 'confirm must be true.',
		});
	});

	it('GET dashboard endpoints return grouped totals and support cursor pagination', async () => {
		const payloadA = '%PDF-bill-dashboard-a';
		const payloadB = '%PDF-bill-dashboard-b';
		const payloadC = '%PDF-bill-dashboard-c';
		extractionByPayload.set(
			payloadA,
			buildExtraction({
				customerNumber: 'CUST-1',
				referenceMonth: 'JAN/2026',
				electricEnergy: { quantityKwh: 10, valueBrl: 20 },
				sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
				compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
				municipalPublicLightingContribution: { valueBrl: 5 },
			}),
		);
		extractionByPayload.set(
			payloadB,
			buildExtraction({
				customerNumber: 'CUST-1',
				referenceMonth: 'FEB/2026',
				electricEnergy: { quantityKwh: 20, valueBrl: 30 },
				sceeeEnergyWithoutIcms: { quantityKwh: 1, valueBrl: 4 },
				compensatedEnergyGdI: { quantityKwh: 2, valueBrl: 2 },
				municipalPublicLightingContribution: { valueBrl: 6 },
			}),
		);
		extractionByPayload.set(
			payloadC,
			buildExtraction({
				customerNumber: 'CUST-2',
				referenceMonth: 'FEB/2026',
				electricEnergy: { quantityKwh: 7, valueBrl: 9 },
				sceeeEnergyWithoutIcms: { quantityKwh: 3, valueBrl: 1 },
				compensatedEnergyGdI: { quantityKwh: 4, valueBrl: 8 },
				municipalPublicLightingContribution: { valueBrl: 2 },
			}),
		);

		await uploadPdf({ payload: payloadA, fileName: 'bill-a.pdf' });
		await uploadPdf({ payload: payloadB, fileName: 'bill-b.pdf' });
		await uploadPdf({ payload: payloadC, fileName: 'bill-c.pdf' });

		const energy = await app.inject({
			method: 'GET',
			url: '/api/dashboards/energy?customerNumber=CUST-1&from=2026-01&to=2026-02&limit=10',
		});
		const energyBody = energy.json() as {
			items: Array<Record<string, unknown>>;
		};
		expect(energy.statusCode).toBe(200);
		expect(energyBody.items).toEqual(
			expect.arrayContaining([
				{
					referenceMonthDate: '2026-01-01',
					energyConsumptionKwh: 12,
					compensatedEnergyKwh: 1,
				},
				{
					referenceMonthDate: '2026-02-01',
					energyConsumptionKwh: 21,
					compensatedEnergyKwh: 2,
				},
			]),
		);

		const finance = await app.inject({
			method: 'GET',
			url: '/api/dashboards/finance?customerNumber=CUST-1&from=2026-01&to=2026-02&limit=10',
		});
		const financeBody = finance.json() as {
			items: Array<Record<string, unknown>>;
			pageInfo: { nextCursor: string | null };
		};
		expect(finance.statusCode).toBe(200);
		expect(financeBody.items).toEqual(
			expect.arrayContaining([
				{
					referenceMonthDate: '2026-01-01',
					totalAmountWithoutGdBrl: 28,
					gdSavingsBrl: 1,
				},
				{
					referenceMonthDate: '2026-02-01',
					totalAmountWithoutGdBrl: 40,
					gdSavingsBrl: 2,
				},
			]),
		);

		const energyPageOne = await app.inject({
			method: 'GET',
			url: '/api/dashboards/energy?customerNumber=CUST-1&limit=1',
		});
		const energyPageOneBody = energyPageOne.json() as {
			items: Array<Record<string, unknown>>;
			pageInfo: { nextCursor: string | null };
		};
		expect(energyPageOne.statusCode).toBe(200);
		expect(energyPageOneBody.items).toHaveLength(1);
		expect(energyPageOneBody.pageInfo.nextCursor).not.toBeNull();

		const energyPageTwo = await app.inject({
			method: 'GET',
			url: `/api/dashboards/energy?customerNumber=CUST-1&limit=1&cursor=${energyPageOneBody.pageInfo.nextCursor}`,
		});
		const energyPageTwoBody = energyPageTwo.json() as {
			items: Array<Record<string, unknown>>;
		};
		expect(energyPageTwo.statusCode).toBe(200);
		expect(energyPageTwoBody.items).toHaveLength(1);
		expect(energyPageTwoBody.items[0].referenceMonthDate).not.toBe(
			energyPageOneBody.items[0].referenceMonthDate,
		);
	});
});
