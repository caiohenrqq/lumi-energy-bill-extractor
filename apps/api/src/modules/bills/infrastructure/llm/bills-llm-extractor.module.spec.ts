import { BILLS_LLM_EXTRACTOR } from '@modules/bills/application/ports/bills-llm-extractor.port';
import { BillsOpenAiLlmExtractorAdapter } from './openai/bills-openai-llm-extractor.adapter';
import { billsLlmExtractorProvider } from './bills-llm-extractor.module';

describe('billsLlmExtractorProvider', () => {
	it('binds BILLS_LLM_EXTRACTOR to OpenAI adapter', () => {
		expect(billsLlmExtractorProvider).toEqual({
			provide: BILLS_LLM_EXTRACTOR,
			useExisting: BillsOpenAiLlmExtractorAdapter,
		});
	});
});
