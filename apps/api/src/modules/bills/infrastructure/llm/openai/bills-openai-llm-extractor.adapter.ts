import { AppConfigService } from '@core/config/app/app-config.service';
import type {
	BillLlmExtractionResult,
	BillsLlmExtractorPort,
	ExtractBillFromPdfInput,
} from '@modules/bills/application/ports/bills-llm-extractor.port';
import {
	BadRequestException,
	Inject,
	Injectable,
	Optional,
} from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import OpenAI from 'openai';
import { BILLS_EXTRACTION_PROMPT } from '../constants/bills-extraction-prompt';
import { BILLS_EXTRACTION_SCHEMA } from '../constants/bills-extraction-schema';

const OPENAI_MODEL = 'gpt-4.1';
const OPENAI_CLIENT = 'OPENAI_CLIENT';

type OpenAiResponseUsage = {
	input_tokens?: number | null;
	output_tokens?: number | null;
};

type OpenAiResponse = {
	output_text?: string;
	model?: string;
	usage?: OpenAiResponseUsage | null;
};

type OpenAiClient = {
	responses: {
		create(input: unknown): Promise<OpenAiResponse>;
	};
};

@Injectable()
export class BillsOpenAiLlmExtractorAdapter implements BillsLlmExtractorPort {
	private readonly client: OpenAiClient;

	describe() {
		return {
			provider: 'openai' as const,
			model: OPENAI_MODEL,
		};
	}

	constructor(
		private readonly appConfig: AppConfigService,
		@Optional()
		@Inject(OPENAI_CLIENT)
		client?: OpenAiClient,
	) {
		this.client =
			client ??
			new OpenAI({
				apiKey: this.appConfig.openAiApiKey,
			});
	}

	async extractFromPdf(
		input: ExtractBillFromPdfInput,
	): Promise<BillLlmExtractionResult> {
		const fileData = `data:${input.mimeType ?? 'application/pdf'};base64,${input.pdf.toString('base64')}`;

		let response: OpenAiResponse;
		try {
			response = await this.client.responses.create({
				model: OPENAI_MODEL,
				input: [
					{
						role: 'user',
						content: [
							{
								type: 'input_text',
								text: BILLS_EXTRACTION_PROMPT,
							},
							{
								type: 'input_file',
								filename: input.filename ?? 'bill.pdf',
								file_data: fileData,
							},
						],
					},
				],
				text: {
					format: {
						type: 'json_schema',
						name: 'bill_extraction',
						schema: BILLS_EXTRACTION_SCHEMA,
						strict: true,
					},
				},
			});
		} catch {
			throw new BadRequestException({
				code: ERROR_CODES.LLM_PROVIDER_ERROR,
				message: 'LLM provider request failed.',
			});
		}

		const raw = response.output_text?.trim();
		if (!raw) {
			throw new BadRequestException({
				code: ERROR_CODES.LLM_INVALID_RESPONSE,
				message: 'LLM returned an empty response.',
			});
		}

		let parsed: unknown;
		try {
			parsed = JSON.parse(raw);
		} catch {
			throw new BadRequestException({
				code: ERROR_CODES.LLM_INVALID_RESPONSE,
				message: 'LLM returned invalid JSON.',
			});
		}

		return {
			parsed,
			raw,
			usage: {
				inputTokens: response.usage?.input_tokens ?? null,
				outputTokens: response.usage?.output_tokens ?? null,
			},
			model: response.model ?? OPENAI_MODEL,
			provider: 'openai',
		};
	}
}
