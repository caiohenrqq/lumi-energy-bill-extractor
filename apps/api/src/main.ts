import { AppConfigService } from '@core/config/app/app-config.service';
import { setupSwagger } from '@core/openapi/swagger';
import { ensureRequestId } from '@core/request-context/request-id.utils';
import multipart from '@fastify/multipart';
import { NestFactory } from '@nestjs/core';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

async function bootstrap() {
	const fastifyAdapter = new FastifyAdapter({
		genReqId: (req): string =>
			ensureRequestId(
				req.headers['x-request-id'] as string | string[] | undefined,
			),
	});

	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		fastifyAdapter,
		{ bufferLogs: true },
	);

	app.useLogger(app.get(Logger));

	const appConfig = app.get(AppConfigService);
	const corsOrigins = appConfig.corsAllowedOrigins;

	app.enableCors({
		origin: corsOrigins.includes('*') ? true : corsOrigins,
		credentials: true,
	});

	await app.register(multipart, {
		limits: {
			fileSize: appConfig.uploadFileSizeLimitBytes,
		},
	});

	app.setGlobalPrefix('api');

	if (appConfig.swaggerEnabled) setupSwagger(app);

	await app.listen({ port: appConfig.port, host: '0.0.0.0' });
}
bootstrap();
