import { AppConfigModule } from '@core/config/app/app-config.module';
import { BILLS_LLM_EXTRACTOR } from '@modules/bills/application/ports/bills-llm-extractor.port';
import { Module } from '@nestjs/common';
import { BillsOpenAiLlmExtractorAdapter } from './openai/bills-openai-llm-extractor.adapter';

export const billsLlmExtractorProvider = {
	provide: BILLS_LLM_EXTRACTOR,
	useExisting: BillsOpenAiLlmExtractorAdapter,
};

@Module({
	imports: [AppConfigModule],
	providers: [BillsOpenAiLlmExtractorAdapter, billsLlmExtractorProvider],
	exports: [BILLS_LLM_EXTRACTOR],
})
export class BillsLlmExtractorModule {}
