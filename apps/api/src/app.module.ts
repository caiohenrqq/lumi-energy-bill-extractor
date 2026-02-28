import { AppConfigModule } from '@core/config/app/app-config.module';
import { AppConfigService } from '@core/config/app/app-config.service';
import { validateEnv } from '@core/config/env/env.config';
import { PrismaModule } from '@core/database/prisma.module';
import { DomainExceptionFilter } from '@core/filters/domain-exception.filter';
import { HttpLoggingInterceptor } from '@core/interceptors/http-logging.interceptor';
import { createPinoHttpConfig } from '@core/logger/pino-http.config';
import { RequestContextMiddleware } from '@core/request-context/request-context.middleware';
import { RequestContextModule } from '@core/request-context/request-context.module';
import { ProductionAbuseProtectionMiddleware } from '@core/security/production-abuse-protection.middleware';
import { BillsModule } from '@modules/bills/bills.module';
import { SystemModule } from '@modules/system/system.module';
import {
	MiddlewareConsumer,
	Module,
	type NestModule,
	RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			cache: true,
			validate: validateEnv,
			envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
		}),
		RequestContextModule,
		AppConfigModule,
		PrismaModule,
		BillsModule,
		SystemModule,
		LoggerModule.forRootAsync({
			imports: [AppConfigModule],
			inject: [AppConfigService],
			useFactory: (appConfig: AppConfigService) => ({
				pinoHttp: createPinoHttpConfig(appConfig),
			}),
		}),
	],
	providers: [
		{
			provide: APP_FILTER,
			useClass: DomainExceptionFilter,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: HttpLoggingInterceptor,
		},
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer
			.apply(RequestContextMiddleware, ProductionAbuseProtectionMiddleware)
			.forRoutes({ path: '{*path}', method: RequestMethod.ALL });
	}
}
