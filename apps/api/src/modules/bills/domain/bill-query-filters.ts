import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import {
	parseReferenceMonthToUtcDate,
	parseYearMonthToUtcDate,
} from './reference-month';

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

type RawCommonQuery = {
	customerNumber?: string;
	from?: string;
	to?: string;
	referenceMonth?: string;
	limit?: string;
	cursor?: string;
};

export type ParsedCommonQuery = {
	customerNumber: string | null;
	referenceMonthDate: Date | null;
	fromReferenceMonthDate: Date | null;
	toReferenceMonthDate: Date | null;
	limit: number;
};

export type ParsedBillsPageCursor = {
	createdAt: Date;
	id: string;
};

export type ParsedBillsDashboardCursor = {
	referenceMonthDate: Date;
};

export type ParsedListBillsQuery = ParsedCommonQuery & {
	cursor: ParsedBillsPageCursor | null;
};

export type ParsedDashboardQuery = ParsedCommonQuery & {
	groupBy: 'month';
	cursor: ParsedBillsDashboardCursor | null;
};

export type RawListBillsQuery = RawCommonQuery;

export type RawDashboardQuery = RawCommonQuery & {
	groupBy?: string;
};

const invalidQuery = (message: string): never => {
	throw new BadRequestException({
		code: ERROR_CODES.VALIDATION_ERROR,
		message,
	});
};

const parseCustomerNumber = (value?: string): string | null => {
	if (value === undefined) return null;
	const normalized = value.trim();
	if (!normalized) invalidQuery('customerNumber cannot be empty.');
	return normalized;
};

const parseLimit = (value?: string): number => {
	if (value === undefined) return DEFAULT_PAGE_LIMIT;
	const parsed = Number.parseInt(value, 10);
	if (!Number.isInteger(parsed) || parsed <= 0) {
		invalidQuery('limit must be a positive integer.');
	}
	if (parsed > MAX_PAGE_LIMIT) {
		invalidQuery(`limit cannot be greater than ${MAX_PAGE_LIMIT}.`);
	}
	return parsed;
};

const parseCommonQuery = (input: RawCommonQuery): ParsedCommonQuery => {
	const customerNumber = parseCustomerNumber(input.customerNumber);
	const limit = parseLimit(input.limit);

	if (input.referenceMonth && (input.from || input.to)) {
		invalidQuery('referenceMonth cannot be combined with from/to filters.');
	}

	const referenceMonthDate = input.referenceMonth
		? parseReferenceMonthToUtcDate(input.referenceMonth)
		: null;
	if (input.referenceMonth && !referenceMonthDate) {
		invalidQuery('referenceMonth must follow MMM/YYYY format.');
	}

	const fromReferenceMonthDate = input.from
		? parseYearMonthToUtcDate(input.from)
		: null;
	if (input.from && !fromReferenceMonthDate) {
		invalidQuery('from must follow YYYY-MM format.');
	}

	const toReferenceMonthDate = input.to
		? parseYearMonthToUtcDate(input.to)
		: null;
	if (input.to && !toReferenceMonthDate) {
		invalidQuery('to must follow YYYY-MM format.');
	}

	if (
		fromReferenceMonthDate &&
		toReferenceMonthDate &&
		fromReferenceMonthDate.getTime() > toReferenceMonthDate.getTime()
	) {
		invalidQuery('from cannot be greater than to.');
	}

	return {
		customerNumber,
		referenceMonthDate,
		fromReferenceMonthDate,
		toReferenceMonthDate,
		limit,
	};
};

const decodeBase64 = (cursor: string): string => {
	try {
		return Buffer.from(cursor, 'base64').toString('utf8');
	} catch {
		return invalidQuery('cursor is not valid.');
	}
};

const parseIsoDate = (value: string): Date => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) invalidQuery('cursor is not valid.');
	return date;
};

export const parseListBillsCursor = (
	cursor?: string,
): ParsedBillsPageCursor | null => {
	if (!cursor) return null;

	const decoded = decodeBase64(cursor);
	const [token, createdAtText, id] = decoded.split('|');
	if (token !== 'bills' || !createdAtText || !id) {
		invalidQuery('cursor is not valid.');
	}

	return {
		createdAt: parseIsoDate(createdAtText),
		id,
	};
};

export const encodeListBillsCursor = (
	cursor: ParsedBillsPageCursor | null,
): string | null => {
	if (!cursor) return null;
	return Buffer.from(
		`bills|${cursor.createdAt.toISOString()}|${cursor.id}`,
		'utf8',
	).toString('base64');
};

export const parseDashboardCursor = (
	cursor?: string,
): ParsedBillsDashboardCursor | null => {
	if (!cursor) return null;

	const decoded = decodeBase64(cursor);
	const [token, referenceMonthDateText] = decoded.split('|');
	if (token !== 'month' || !referenceMonthDateText) {
		invalidQuery('cursor is not valid.');
	}

	const monthMatch = referenceMonthDateText.trim().match(/^(\d{4}-\d{2})-01$/);
	if (!monthMatch) {
		return invalidQuery('cursor is not valid.');
	}
	const referenceMonthDate = parseYearMonthToUtcDate(monthMatch[1]);
	if (!referenceMonthDate) return invalidQuery('cursor is not valid.');

	return { referenceMonthDate };
};

export const encodeDashboardCursor = (
	cursor: ParsedBillsDashboardCursor | null,
): string | null => {
	if (!cursor) return null;
	return Buffer.from(
		`month|${cursor.referenceMonthDate.toISOString().slice(0, 10)}`,
		'utf8',
	).toString('base64');
};

export const parseListBillsQuery = (
	input: RawListBillsQuery,
): ParsedListBillsQuery => {
	return {
		...parseCommonQuery(input),
		cursor: parseListBillsCursor(input.cursor),
	};
};

export const parseDashboardQuery = (
	input: RawDashboardQuery,
): ParsedDashboardQuery => {
	const groupBy = input.groupBy ?? 'month';
	if (groupBy !== 'month') {
		invalidQuery('groupBy must be "month".');
	}

	return {
		...parseCommonQuery(input),
		groupBy: 'month',
		cursor: parseDashboardCursor(input.cursor),
	};
};
