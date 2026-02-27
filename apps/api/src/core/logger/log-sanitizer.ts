const CONTROL_CHARS_REGEX = /[\\u0000-\\u001f\\u007f]/g;
const DEFAULT_MAX_LOG_STRING_LENGTH = 512;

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
