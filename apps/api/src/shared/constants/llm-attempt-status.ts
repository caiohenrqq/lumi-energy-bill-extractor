export const LLM_ATTEMPT_STATUS = {
	SUCCESS: 'SUCCESS',
	FAILURE: 'FAILURE',
} as const;

export type LlmAttemptStatus =
	(typeof LLM_ATTEMPT_STATUS)[keyof typeof LLM_ATTEMPT_STATUS];
