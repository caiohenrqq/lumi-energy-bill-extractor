import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const setupSwagger = (app: NestFastifyApplication): void => {
	const swaggerConfig = new DocumentBuilder()
		.setTitle('Lumi Energy Bill Extractor API')
		.setDescription(
			'REST API for energy invoice upload, extraction, and dashboards.',
		)
		.setVersion('1.0.0')
		.build();

	const document = SwaggerModule.createDocument(app, swaggerConfig);
	SwaggerModule.setup('docs', app, document);
};
