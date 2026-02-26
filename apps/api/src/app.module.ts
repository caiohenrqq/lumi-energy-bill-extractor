import { AppConfigModule } from '@core/config/app/app-config.module';
import { AppConfigService } from '@core/config/app/app-config.service';
import { validateEnv } from '@core/config/env/env.config';
import { PrismaModule } from '@core/database/prisma.module';
import { BillsModule } from '@modules/bills/bills.module';
import { SystemModule } from '@modules/system/system.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			cache: true,
			validate: validateEnv,
		}),
		AppConfigModule,
		PrismaModule,
		BillsModule,
		SystemModule,
		LoggerModule.forRootAsync({
			imports: [AppConfigModule],
			inject: [AppConfigService],
			useFactory: (appConfig: AppConfigService) => ({
				pinoHttp: {
					level: appConfig.logLevel,
				},
			}),
		}),
	],
})
export class AppModule {}
