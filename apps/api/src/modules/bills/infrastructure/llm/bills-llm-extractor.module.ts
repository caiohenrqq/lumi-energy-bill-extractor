import { BILLS_LLM_EXTRACTOR } from '@modules/bills/application/ports/bills-llm-extractor.port';
import { Module } from '@nestjs/common';
import { BillsOpenAiLlmExtractorAdapter } from './openai/bills-openai-llm-extractor.adapter';
import { OpenAiModule } from './openai/openai.module';

export const billsLlmExtractorProvider = {
	provide: BILLS_LLM_EXTRACTOR,
	useExisting: BillsOpenAiLlmExtractorAdapter,
};

@Module({
	imports: [OpenAiModule],
	providers: [BillsOpenAiLlmExtractorAdapter, billsLlmExtractorProvider],
	exports: [BILLS_LLM_EXTRACTOR],
})
export class BillsLlmExtractorModule {}
