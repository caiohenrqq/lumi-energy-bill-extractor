import { AppConfigService } from '@core/config/app/app-config.service';
import { setupSwagger } from '@core/openapi/swagger';
import multipart from '@fastify/multipart';
import { NestFactory } from '@nestjs/core';
import {
	FastifyAdapter,
	type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

async function bootstrap() {
	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		new FastifyAdapter(),
		{ bufferLogs: true },
	);

	app.useLogger(app.get(Logger));

	const appConfig = app.get(AppConfigService);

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
