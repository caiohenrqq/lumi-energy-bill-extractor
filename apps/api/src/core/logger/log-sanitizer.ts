const CONTROL_CHARS_REGEX = /[\\u0000-\\u001f\\u007f]/g;
export const DEFAULT_MAX_LOG_STRING_LENGTH = 500;
export const DEFAULT_MAX_LOG_ARRAY_LENGTH = 20;

export const sanitizeLogString = (
	value: unknown,
	maxLength = DEFAULT_MAX_LOG_STRING_LENGTH,
): string | null => {
	if (typeof value !== 'string') return null;
	const normalized = value.trim().replace(CONTROL_CHARS_REGEX, ' ');
	if (!normalized) return null;

	if (normalized.length <= maxLength) return normalized;

	return normalized.slice(0, maxLength);
};

export const capLogArray = <T>(
	value: readonly T[] | null | undefined,
	maxLength = DEFAULT_MAX_LOG_ARRAY_LENGTH,
): T[] | null => {
	if (!Array.isArray(value)) return null;
	return value.slice(0, maxLength);
};
