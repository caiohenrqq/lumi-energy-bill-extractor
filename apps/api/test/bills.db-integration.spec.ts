import { randomUUID } from 'node:crypto';
import { AppConfigService } from '@core/config/app/app-config.service';
import { PrismaService } from '@core/database/prisma.service';
import multipart from '@fastify/multipart';
import {
	BILLS_LLM_EXTRACTOR,
	type BillLlmExtractionResult,
} from '@modules/bills/application/ports/bills-llm-extractor.port';
import type { DynamicModule, ForwardReference, Type } from '@nestjs/common';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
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
	const llmExtractorMock = {
		describe: jest.fn(() => ({
			provider: OPENAI_PROVIDER,
			model: OPENAI_MODEL,
		})),
		extractFromPdf: jest.fn(
			async (input: { pdf: Buffer }): Promise<BillLlmExtractionResult> => {
				const payloadKey = input.pdf.toString('utf8');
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
