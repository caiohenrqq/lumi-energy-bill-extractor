import { AppConfigService } from '@core/config/app/app-config.service';
import { PrismaService } from '@core/database/prisma.service';
import multipart from '@fastify/multipart';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from './../src/app.module';

describe('System (e2e)', () => {
	let app: NestFastifyApplication;

	beforeEach(async () => {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(PrismaService)
			.useValue({})
			.compile();

		app = moduleFixture.createNestApplication<NestFastifyApplication>(
			new FastifyAdapter(),
		);

		const appConfig = app.get(AppConfigService);
		await app.register(multipart, {
			limits: {
				fileSize: appConfig.uploadFileSizeLimitBytes,
			},
		});

		app.setGlobalPrefix('api');
		await app.init();
		await app.getHttpAdapter().getInstance().ready();
	});

	afterEach(async () => {
		if (app) await app.close();
	});

	it('GET /api/health returns 200 and status ok', async () => {
		const response = await app.inject({
			method: 'GET',
			url: '/api/health',
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({ status: 'ok' });
		expect(response.headers['x-request-id']).toBeDefined();
	});

	it('GET /api/health echoes incoming x-request-id header', async () => {
		const requestId = 'test-request-id';
		const response = await app.inject({
			method: 'GET',
			url: '/api/health',
			headers: {
				'x-request-id': requestId,
			},
		});

		expect(response.statusCode).toBe(200);
		expect(response.headers['x-request-id']).toBe(requestId);
	});
});
