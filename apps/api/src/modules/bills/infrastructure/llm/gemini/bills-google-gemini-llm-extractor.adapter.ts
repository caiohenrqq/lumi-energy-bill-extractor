import type {
	BillLlmExtractionResult,
	BillsLlmExtractorPort,
	ExtractBillFromPdfInput,
} from '@modules/bills/application/ports/bills-llm-extractor.port';
import { Injectable, NotImplementedException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';

@Injectable()
export class BillsGoogleGeminiLlmExtractorAdapter
	implements BillsLlmExtractorPort
{
	describe() {
		return {
			provider: 'google-gemini' as const,
			model: 'not-implemented',
		};
	}

	async extractFromPdf(
		_input: ExtractBillFromPdfInput,
	): Promise<BillLlmExtractionResult> {
		throw new NotImplementedException({
			code: ERROR_CODES.LLM_PROVIDER_ERROR,
			message: 'Google Gemini provider adapter is not implemented yet.',
		});
	}
}
