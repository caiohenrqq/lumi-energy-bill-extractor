import { PrismaService } from '@core/database/prisma.service';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from './../src/app.module';

describe('System (e2e)', () => {
	let app: NestFastifyApplication;

	beforeEach(async () => {
		process.env.DATABASE_URL ??= 'postgresql://user:pass@localhost:5432/test';
		process.env.OPENAI_API_KEY ??= 'test-key';

		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(PrismaService)
			.useValue({})
			.compile();

		app = moduleFixture.createNestApplication<NestFastifyApplication>(
			new FastifyAdapter(),
		);
		app.setGlobalPrefix('api');
		await app.init();
		await app.getHttpAdapter().getInstance().ready();
	});

	afterEach(async () => {
		if (app) await app.close();
	});

	it('/api/health (GET)', () => {
		return app
			.inject({ method: 'GET', url: '/api/health' })
			.then((response) => {
				expect(response.statusCode).toBe(200);
				expect(response.json()).toEqual({ status: 'ok' });
			});
	});
});
