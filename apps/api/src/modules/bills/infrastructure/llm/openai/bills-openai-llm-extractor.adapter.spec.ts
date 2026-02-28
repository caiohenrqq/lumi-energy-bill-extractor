import { ERROR_CODES } from '@shared/constants/error-codes';
import { OPENAI_MODEL, OPENAI_PROVIDER } from '@shared/constants/llm-models';
import {
	BillsOpenAiLlmExtractorAdapter,
	type OpenAiResponsesClient,
} from './bills-openai-llm-extractor.adapter';

type MockClient = {
	responses: {
		create: jest.MockedFunction<OpenAiResponsesClient['responses']['create']>;
	};
};

describe('BillsOpenAiLlmExtractorAdapter', () => {
	const createClient = (): MockClient => ({
		responses: {
			create: jest.fn(),
		},
	});

	it('describes extractor identity', () => {
		const adapter = new BillsOpenAiLlmExtractorAdapter(createClient());

		expect(adapter.describe()).toEqual({
			provider: OPENAI_PROVIDER,
			model: OPENAI_MODEL,
		});
	});

	it('maps OpenAI response into extraction result', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{"customer_number":"123"}',
			model: OPENAI_MODEL,
			usage: {
				input_tokens: 111,
				output_tokens: 222,
			},
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(client);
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
			model: OPENAI_MODEL,
			provider: OPENAI_PROVIDER,
		});
		const calledWith = client.responses.create.mock.calls[0]?.[0] as {
			model: string;
			input: Array<{
				content: Array<{ type: string; filename?: string; file_data?: string }>;
			}>;
			text: { format: { type: string; name: string; strict: boolean } };
		};

		expect(calledWith).toEqual(
			expect.objectContaining({
				model: OPENAI_MODEL,
				text: expect.objectContaining({
					format: expect.objectContaining({
						type: 'json_schema',
						name: 'bill_extraction',
						strict: true,
					}),
				}),
			}),
		);
		const userInput = calledWith.input.find(
			(item) =>
				item.content.some((part) => part.type === 'input_file'),
		);
		expect(userInput?.content).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					type: 'input_file',
					filename: 'bill.pdf',
					file_data: expect.stringMatching(
						/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/,
					),
				}),
			]),
		);
	});

	it('sanitizes filename before sending file to provider', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{"customer_number":"123"}',
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(client);
		await adapter.extractFromPdf({
			pdf: Buffer.from('%PDF-1.7', 'ascii'),
			filename: 'evil\nname"; DROP TABLE bills; --.pdf',
		});

		const calledWith = client.responses.create.mock.calls[0]?.[0] as {
			input: Array<{
				content: Array<{ type: string; filename?: string }>;
			}>;
		};
		const userInput = calledWith.input.find(
			(item) =>
				item.content.some((part) => part.type === 'input_file'),
		);
		const filePart = userInput?.content.find(
			(part) => part.type === 'input_file',
		);

		expect(filePart?.filename).toBe('evil name DROP TABLE bills --.pdf');
	});

	it('uses null usage values when provider does not return token usage', async () => {
		const client = createClient();
		client.responses.create.mockResolvedValue({
			output_text: '{"customer_number":null}',
		});

		const adapter = new BillsOpenAiLlmExtractorAdapter(client);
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

		const adapter = new BillsOpenAiLlmExtractorAdapter(client);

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

		const adapter = new BillsOpenAiLlmExtractorAdapter(client);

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
