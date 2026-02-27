import { AppConfigService } from '@core/config/app/app-config.service';
import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { BillsOpenAiLlmExtractorAdapter } from './bills-openai-llm-extractor.adapter';

type MockClient = {
	responses: {
		create: jest.Mock;
	};
};

describe('BillsOpenAiLlmExtractorAdapter', () => {
	const createAppConfig = (): AppConfigService =>
		({
			openAiApiKey: 'test-key',
		}) as unknown as AppConfigService;

	const createClient = (): MockClient => ({
		responses: {
			create: jest.fn(),
		},
	});

	it('describes extractor identity', () => {
		const adapter = new BillsOpenAiLlmExtractorAdapter(createAppConfig());

		expect(adapter.describe()).toEqual({
			provider: 'openai',
			model: 'gpt-4.1',
		});
	});

	it('maps OpenAI response into extraction result', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{"customer_number":"123"}',
			model: 'gpt-4.1',
			usage: {
				input_tokens: 111,
				output_tokens: 222,
			},
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(
			createAppConfig(),
			client,
		);
		const result = await adapter.extractFromPdf({
			pdf: Buffer.from('%PDF-1.7', 'ascii'),
			filename: 'bill.pdf',
			mimeType: 'application/pdf',
		});

		expect(result).toEqual({
			parsed: { customer_number: '123' },
			raw: '{"customer_number":"123"}',
			usage: {
				inputTokens: 111,
				outputTokens: 222,
			},
			model: 'gpt-4.1',
			provider: 'openai',
		});
		expect(client.responses.create).toHaveBeenCalledWith(
			expect.objectContaining({
				model: 'gpt-4.1',
				text: expect.objectContaining({
					format: expect.objectContaining({
						type: 'json_schema',
						name: 'bill_extraction',
					}),
				}),
			}),
		);
	});

	it('uses null usage values when provider does not return token usage', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{"customer_number":null}',
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(
			createAppConfig(),
			client,
		);
		const result = await adapter.extractFromPdf({
			pdf: Buffer.from('%PDF-1.7', 'ascii'),
		});

		expect(result.usage).toEqual({
			inputTokens: null,
			outputTokens: null,
		});
	});

	it('throws LLM_PROVIDER_ERROR when provider request fails', async () => {
		const client = createClient();
		client.responses.create.mockRejectedValue(new Error('provider down'));

		const adapter = new BillsOpenAiLlmExtractorAdapter(
			createAppConfig(),
			client,
		);

		await expect(
			adapter.extractFromPdf({
				pdf: Buffer.from('%PDF-1.7', 'ascii'),
			}),
		).rejects.toMatchObject({
			response: {
				code: ERROR_CODES.LLM_PROVIDER_ERROR,
			},
		});
	});

	it('throws LLM_INVALID_RESPONSE when provider returns invalid JSON', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{invalid-json',
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(
			createAppConfig(),
			client,
		);

		await expect(
			adapter.extractFromPdf({
				pdf: Buffer.from('%PDF-1.7', 'ascii'),
			}),
		).rejects.toBeInstanceOf(BadRequestException);
		await expect(
			adapter.extractFromPdf({
				pdf: Buffer.from('%PDF-1.7', 'ascii'),
			}),
		).rejects.toMatchObject({
			response: {
				code: ERROR_CODES.LLM_INVALID_RESPONSE,
			},
		});
	});
});
