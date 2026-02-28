import { BadRequestException } from '@nestjs/common';
import { DomainError } from '@shared/domain-error';

type LogErrorOptions = {
	includeStack?: boolean;
	isOperational?: boolean;
};

type PrimitiveObject = Record<string, unknown>;

const asObject = (value: unknown): PrimitiveObject | null => {
	if (!value || typeof value !== 'object') return null;
	return value as PrimitiveObject;
};

const getStringProp = (value: unknown, key: string): string | null => {
	const objectValue = asObject(value);
	if (!objectValue) return null;
	const prop = objectValue[key];
	return typeof prop === 'string' ? prop : null;
};

const extractCodeFromBadRequest = (
	error: BadRequestException,
): string | null => {
	const response = error.getResponse();
	if (typeof response === 'string') return null;
	const responseObj = asObject(response);
	return typeof responseObj?.code === 'string' ? responseObj.code : null;
};

const extractCause = (error: unknown): unknown => {
	const candidate = asObject(error)?.cause;
	if (!candidate) return null;
	if (candidate instanceof Error) {
		return {
			type: candidate.name,
			message: candidate.message,
			code: getStringProp(candidate, 'code'),
		};
	}
	return candidate;
};

export const buildErrorLog = (
	error: unknown,
	options?: LogErrorOptions,
): { error: PrimitiveObject; cause: unknown; isOperational?: boolean } => {
	const includeStack = options?.includeStack ?? true;
	const isOperational = options?.isOperational;

	if (error instanceof DomainError) {
		return {
			error: {
				type: error.name,
				code: error.code,
				message: error.message,
				...(includeStack ? { stack: error.stack } : {}),
			},
			cause: extractCause(error),
			...(isOperational === undefined ? {} : { isOperational }),
		};
	}

	if (error instanceof BadRequestException) {
		return {
			error: {
				type: error.name,
				code: extractCodeFromBadRequest(error),
				message: error.message,
				...(includeStack ? { stack: error.stack } : {}),
			},
			cause: extractCause(error),
			...(isOperational === undefined ? {} : { isOperational }),
		};
	}

	if (error instanceof Error) {
		const genericCode = getStringProp(error, 'code');
		const dbCode = getStringProp(error, 'code');
		const dbTable = getStringProp(error, 'table');

		return {
			error: {
				type: error.name,
				code: genericCode,
				message: error.message,
				...(includeStack ? { stack: error.stack } : {}),
			},
			cause: extractCause(error),
			...(dbCode || dbTable
				? {
						db: {
							code: dbCode,
							table: dbTable,
						},
					}
				: {}),
			...(isOperational === undefined ? {} : { isOperational }),
		};
	}

	return {
		error: {
			type: 'UnknownError',
			code: null,
			message: 'Unknown error.',
		},
		cause: null,
		...(isOperational === undefined ? {} : { isOperational }),
	};
};
