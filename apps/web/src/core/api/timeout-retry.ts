import { ApiRequestError, REQUEST_TIMEOUT_CODE } from './http-client';

const sleep = (ms: number) =>
	new Promise((resolve) => window.setTimeout(resolve, ms));

export const isTimeoutError = (error: unknown): error is ApiRequestError => {
	return (
		error instanceof ApiRequestError && error.code === REQUEST_TIMEOUT_CODE
	);
};

export const retryOnTimeout = async <T>(
	task: () => Promise<T>,
	options?: {
		retries?: number;
		delayMs?: number;
		onRetry?: (attempt: number) => void;
	},
): Promise<T> => {
	const retries = options?.retries ?? 2;
	const delayMs = options?.delayMs ?? 10000;

	let attempt = 0;
	while (true) {
		try {
			return await task();
		} catch (error) {
			if (!isTimeoutError(error) || attempt >= retries) {
				throw error;
			}

			attempt += 1;
			options?.onRetry?.(attempt);
			await sleep(delayMs);
		}
	}
};
