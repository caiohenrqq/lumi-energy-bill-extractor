import { resolve } from 'node:path';
import type { AppEnv } from '@core/config/env/env.config';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
	constructor(
		@Inject(ConfigService)
		private readonly config: ConfigService<AppEnv, true>,
	) {}

	get nodeEnv() {
		return this.config.getOrThrow('NODE_ENV', { infer: true });
	}

	get port() {
		return this.config.getOrThrow('PORT', { infer: true });
	}

	get appVersion() {
		return this.config.getOrThrow('APP_VERSION', { infer: true });
	}

	get requestSuccessLogSampleRate() {
		return this.config.getOrThrow('REQUEST_SUCCESS_LOG_SAMPLE_RATE', {
			infer: true,
		});
	}

	get corsAllowedOrigins() {
		const raw = this.config.getOrThrow('CORS_ORIGINS', { infer: true });
		return raw
			.split(',')
			.map((origin) => origin.trim())
			.filter((origin) => origin.length > 0);
	}

	get maxUploadMb() {
		return this.config.getOrThrow('MAX_UPLOAD_MB', { infer: true });
	}

	get uploadDir() {
		return resolve(
			process.cwd(),
			this.config.getOrThrow('UPLOAD_DIR', { infer: true }),
		);
	}

	get databaseUrl() {
		return this.config.getOrThrow('DATABASE_URL', { infer: true });
	}

	get openAiApiKey() {
		return this.config.getOrThrow('OPENAI_API_KEY', { infer: true });
	}

	get retryLlmIfError() {
		return this.config.getOrThrow('RETRY_LLM_IF_ERROR', { infer: true });
	}

	get retryLlmMaxChances() {
		return this.config.getOrThrow('RETRY_LLM_MAX_CHANCES', { infer: true });
	}

	get rateLimitWindowMs() {
		return this.config.getOrThrow('RATE_LIMIT_WINDOW_MS', { infer: true });
	}

	get rateLimitMaxRequests() {
		return this.config.getOrThrow('RATE_LIMIT_MAX_REQUESTS', { infer: true });
	}

	get rateLimitBillsMutationMaxRequests() {
		return this.config.getOrThrow('RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS', {
			infer: true,
		});
	}

	get blockBotUserAgents() {
		return this.config.getOrThrow('BLOCK_BOT_USER_AGENTS', { infer: true });
	}

	get isProduction() {
		return this.nodeEnv === 'production';
	}

	get isDeveloper() {
		return this.nodeEnv === 'development';
	}

	get logLevel(): 'debug' | 'info' {
		return this.isProduction ? 'info' : 'debug';
	}

	get swaggerEnabled() {
		return !this.isProduction;
	}

	get uploadFileSizeLimitBytes() {
		return this.maxUploadMb * 1024 * 1024;
	}
}
