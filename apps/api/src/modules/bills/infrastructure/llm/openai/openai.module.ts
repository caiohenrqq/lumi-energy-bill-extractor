import { AppConfigModule } from '@core/config/app/app-config.module';
import { AppConfigService } from '@core/config/app/app-config.service';
import { Module } from '@nestjs/common';
import OpenAI from 'openai';

export const OPENAI_CLIENT = 'OPENAI_CLIENT';

@Module({
	imports: [AppConfigModule],
	providers: [
		{
			provide: OPENAI_CLIENT,
			inject: [AppConfigService],
			useFactory: (appConfig: AppConfigService) =>
				new OpenAI({
					apiKey: appConfig.openAiApiKey,
				}),
		},
	],
	exports: [OPENAI_CLIENT],
})
export class OpenAiModule {}
