import { AppConfigService } from '@core/config/app/app-config.service';
import {
	Inject,
	Injectable,
	Optional,
	ServiceUnavailableException,
} from '@nestjs/common';
import { OPENAI_MODEL, OPENAI_PROVIDER } from '@shared/constants/llm-models';
import OpenAI from 'openai';

const OPENAI_CLIENT = 'OPENAI_CLIENT';

type OpenAiClient = {
	responses: {
		create(input: unknown): Promise<unknown>;
	};
};

@Injectable()
export class LlmHealthService {
	private readonly client: OpenAiClient;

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

	async check() {
		const startedAt = Date.now();

		try {
			await this.client.responses.create({
				model: OPENAI_MODEL,
				input: [
					{
						role: 'user',
						content: [{ type: 'input_text', text: 'health-check' }],
					},
				],
				max_output_tokens: 16,
			});

			return {
				status: 'ok',
				provider: OPENAI_PROVIDER,
				model: OPENAI_MODEL,
				durationMs: Date.now() - startedAt,
			};
		} catch (error) {
			throw new ServiceUnavailableException({
				code: 'LLM_HEALTH_CHECK_FAILED',
				message: 'Failed to reach LLM provider with current configuration.',
				error: error instanceof Error ? error.message : 'unknown error',
				provider: OPENAI_PROVIDER,
				model: OPENAI_MODEL,
				durationMs: Date.now() - startedAt,
			});
		}
	}
}
