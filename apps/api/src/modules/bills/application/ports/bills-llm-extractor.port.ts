export const BILLS_LLM_EXTRACTOR = Symbol('BILLS_LLM_EXTRACTOR');

export type ExtractBillFromPdfInput = {
	pdf: Buffer;
	filename?: string;
	mimeType?: string;
};

export type BillLlmExtractionResult = {
	parsed: unknown;
	raw: string;
	usage: {
		inputTokens: number | null;
		outputTokens: number | null;
	};
	model: string;
	provider: 'openai' | 'anthropic' | 'google-gemini';
};

export type BillsLlmExtractorIdentity = {
	provider: BillLlmExtractionResult['provider'];
	model: string;
};

export interface BillsLlmExtractorPort {
	describe(): BillsLlmExtractorIdentity;
	extractFromPdf(
		input: ExtractBillFromPdfInput,
	): Promise<BillLlmExtractionResult>;
}
