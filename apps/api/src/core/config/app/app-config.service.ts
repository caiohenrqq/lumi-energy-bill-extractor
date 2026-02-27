// biome-ignore assist/source/organizeImports: <node: breaks biome organizeImports>
import type { AppEnv } from '@core/config/env/env.config';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolve } from 'node:path';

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
