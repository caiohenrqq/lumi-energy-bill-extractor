import { z } from 'zod';

const TRUE_VALUES = ['true', '1', 'yes', 'on'];
const FALSE_VALUES = ['false', '0', 'no', 'off'];

const booleanFromEnv = z.preprocess((value) => {
	if (typeof value === 'string') {
		const normalized = value.trim().toLowerCase();
		if (TRUE_VALUES.includes(normalized)) return true;
		if (FALSE_VALUES.includes(normalized)) return false;
	}

	return value;
}, z.boolean());

export const envSchema = z
	.object({
		NODE_ENV: z
			.enum(['development', 'test', 'production'])
			.default('development'),
		PORT: z.coerce.number().int().positive().default(3000),
		MAX_UPLOAD_MB: z.coerce.number().int().positive().default(10),
		UPLOAD_DIR: z.string().trim().min(1).default('uploads'),
		DATABASE_URL: z.string().trim().min(1),
		RETRY_LLM_IF_ERROR: booleanFromEnv.default(true),
		RETRY_LLM_MAX_CHANCES: z.coerce.number().int().min(1).default(2),
		LLM_PROVIDER: z.enum(['openai']).default('openai'),
		OPENAI_API_KEY: z.string().trim().min(1).optional(),
		OPENAI_MODEL: z.string().trim().min(1).default('gpt-4.1'),
	})
	.superRefine((value, context) => {
		if (value.LLM_PROVIDER === 'openai' && !value.OPENAI_API_KEY) {
			context.addIssue({
				code: 'custom',
				path: ['OPENAI_API_KEY'],
				message: 'OPENAI_API_KEY is required when LLM_PROVIDER=openai.',
			});
		}
	});
