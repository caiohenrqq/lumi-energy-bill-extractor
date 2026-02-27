import http from 'node:http';
import https from 'node:https';

type RequestOptions = {
	host?: string;
	hostname?: string;
	port?: string | number;
	protocol?: string;
	path?: string;
	socketPath?: string;
};

const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

const normalizeHost = (host: string): string => {
	const trimmed = host.trim();
	if (!trimmed) return trimmed;

	const withoutBrackets =
		trimmed.startsWith('[') && trimmed.endsWith(']')
			? trimmed.slice(1, -1)
			: trimmed;
	const hostPart = withoutBrackets.includes(':')
		? withoutBrackets.split(':')[0]
		: withoutBrackets;
	return hostPart.toLowerCase();
};

const ensureAllowedHost = (host: string): void => {
	if (ALLOWED_LOCAL_HOSTS.has(normalizeHost(host))) return;

	throw new Error(
		`External network access is blocked in tests: "${host}". Mock this dependency instead.`,
	);
};

const extractHostFromRequestInput = (
	input: string | URL | RequestOptions,
): string | null => {
	if (typeof input === 'string') {
		if (input.startsWith('/')) return null;
		try {
			const url = new URL(input);
			if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
			return url.hostname;
		} catch {
			return null;
		}
	}

	if (input instanceof URL) {
		if (input.protocol !== 'http:' && input.protocol !== 'https:') return null;
		return input.hostname;
	}

	if (input.socketPath) return null;
	if (input.hostname) return input.hostname;
	if (input.host) return input.host;
	return null;
};

const originalHttpRequest = http.request.bind(http);
const originalHttpGet = http.get.bind(http);
const originalHttpsRequest = https.request.bind(https);
const originalHttpsGet = https.get.bind(https);
const originalFetch = globalThis.fetch;

const guardRequest = <
	T extends (
		input: string | URL | RequestOptions,
		...rest: unknown[]
	) => unknown,
>(
	original: T,
): T => {
	const wrapped = ((
		input: string | URL | RequestOptions,
		...rest: unknown[]
	) => {
		const host = extractHostFromRequestInput(input);
		if (host) ensureAllowedHost(host);
		return original(input, ...rest);
	}) as T;

	return wrapped;
};

beforeAll(() => {
	http.request = guardRequest(originalHttpRequest);
	http.get = guardRequest(originalHttpGet);
	https.request = guardRequest(originalHttpsRequest);
	https.get = guardRequest(originalHttpsGet);

	if (originalFetch) {
		globalThis.fetch = (async (
			input: string | URL | Request,
			init?: RequestInit,
		): Promise<Response> => {
			if (typeof input === 'string' || input instanceof URL) {
				const url = new URL(input, 'http://localhost');
				if (url.protocol === 'http:' || url.protocol === 'https:') {
					ensureAllowedHost(url.hostname);
				}
			} else {
				const requestUrl = new URL(input.url, 'http://localhost');
				if (
					requestUrl.protocol === 'http:' ||
					requestUrl.protocol === 'https:'
				) {
					ensureAllowedHost(requestUrl.hostname);
				}
			}
			return originalFetch(input, init);
		}) as typeof fetch;
	}
});

afterAll(() => {
	http.request = originalHttpRequest;
	http.get = originalHttpGet;
	https.request = originalHttpsRequest;
	https.get = originalHttpsGet;
	if (originalFetch) {
		globalThis.fetch = originalFetch;
	}
});
