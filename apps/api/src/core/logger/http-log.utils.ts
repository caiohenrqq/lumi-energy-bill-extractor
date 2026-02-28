import { HttpException } from '@nestjs/common';
import { DomainError } from '@shared/domain-error';

type RequestLike = {
	id?: string;
	method?: string;
	url?: string;
	originalUrl?: string;
	routeOptions?: { url?: string };
	routerPath?: string;
	routePath?: string;
	route?: { path?: string };
	ip?: string;
	headers?: Record<string, unknown>;
	user?: {
		id?: string;
		userId?: string;
		accountId?: string;
	} | null;
};

type PrimitiveRecord = Record<string, unknown>;

type DbMeta = {
	code: string | null;
	pgCode: string | null;
	table: string | null;
};

type NormalizedHttpError = {
	error: {
		type: string;
		message: string;
		code: string | null;
		stack?: string;
	};
	db?: DbMeta;
};

const asRecord = (value: unknown): PrimitiveRecord | null => {
	if (!value || typeof value !== 'object') return null;
	return value as PrimitiveRecord;
};

const getStringField = (value: unknown, key: string): string | null => {
	const record = asRecord(value);
	if (!record) return null;
	const candidate = record[key];
	return typeof candidate === 'string' ? candidate : null;
};

export const resolveRequestPath = (req: RequestLike): string =>
	(req.originalUrl ?? req.url ?? '').split('?')[0] || '/';

export const resolveRequestRoute = (req: RequestLike): string =>
	req.routeOptions?.url ??
	req.routerPath ??
	req.routePath ??
	req.route?.path ??
	resolveRequestPath(req);

export const resolveRequestIp = (req: RequestLike): string | null => {
	if (req.ip) return req.ip;
	const xForwardedFor = req.headers?.['x-forwarded-for'];
	if (typeof xForwardedFor !== 'string') return null;
	return xForwardedFor.split(',')[0]?.trim() ?? null;
};

export const resolveRequestUserAgent = (req: RequestLike): string | null => {
	const userAgent = req.headers?.['user-agent'];
	return typeof userAgent === 'string' ? userAgent : null;
};

export const resolveUserContext = (
	req: RequestLike,
): { userId: string | null; accountId: string | null } => {
	const user = req.user;
	if (!user) return { userId: null, accountId: null };
	return {
		userId: user.userId ?? user.id ?? null,
		accountId: user.accountId ?? null,
	};
};

const extractDbMeta = (error: unknown): DbMeta | null => {
	const root = asRecord(error);
	if (!root) return null;

	const prismaCode = getStringField(root, 'code');
	const meta = asRecord(root.meta);
	const driverAdapterError = asRecord(meta?.driverAdapterError);
	const cause = asRecord(driverAdapterError?.cause);
	const pgCode = getStringField(cause, 'originalCode');
	const table = getStringField(cause, 'table');

	if (!prismaCode && !pgCode && !table) return null;

	return {
		code: prismaCode,
		pgCode,
		table,
	};
};

const resolveDomainCode = (error: unknown): string | null => {
	if (error instanceof DomainError) return error.code;

	if (error instanceof HttpException) {
		const response = error.getResponse();
		if (typeof response === 'string') return null;
		return getStringField(response, 'code');
	}

	const prismaCode = getStringField(error, 'code');
	if (prismaCode === 'P2021') return 'DB_TABLE_MISSING';

	return null;
};

export const normalizeHttpError = (
	error: unknown,
	options?: { includeStack?: boolean },
): NormalizedHttpError => {
	const includeStack = options?.includeStack ?? true;

	if (error instanceof Error) {
		const normalized: NormalizedHttpError = {
			error: {
				type: error.name,
				message: error.message,
				code: resolveDomainCode(error),
				...(includeStack ? { stack: error.stack } : {}),
			},
		};
		const db = extractDbMeta(error);
		if (db) normalized.db = db;
		return normalized;
	}

	return {
		error: {
			type: 'UnknownError',
			message: 'Unknown error.',
			code: null,
		},
	};
};
