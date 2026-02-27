import { randomUUID } from 'node:crypto';

const MAX_REQUEST_ID_LENGTH = 128;

export const sanitizeRequestId = (value: unknown): string | null => {
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	return trimmed.slice(0, MAX_REQUEST_ID_LENGTH);
};

export const resolveRequestIdFromHeader = (
	headerValue: string | string[] | undefined,
): string | null => {
	if (Array.isArray(headerValue)) {
		return sanitizeRequestId(headerValue[0]);
	}
	return sanitizeRequestId(headerValue as string);
};

export const ensureRequestId = (
	headerValue: string | string[] | undefined,
): string => {
	return resolveRequestIdFromHeader(headerValue) ?? randomUUID();
};
