import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppConfigService } from '@core/config/app/app-config.service';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';

type CounterState = {
	count: number;
	resetAtMs: number;
};

@Injectable()
export class ProductionAbuseProtectionMiddleware implements NestMiddleware {
	private readonly counters = new Map<string, CounterState>();
	private cleanupTick = 0;

	constructor(private readonly appConfig: AppConfigService) {}

	use(req: IncomingMessage, res: ServerResponse, next: () => void) {
		if (!this.appConfig.isProduction) return next();

		const method = (req.method ?? 'GET').toUpperCase();
		if (method === 'OPTIONS') return next();

		const path = this.getPath(req.url);
		if (path.startsWith('/api/health')) return next();

		const userAgent = this.getHeader(req, 'user-agent');
		if (this.appConfig.blockBotUserAgents && this.isLikelyRobot(userAgent)) {
			this.sendJson(res, 403, {
				code: ERROR_CODES.ROBOT_BLOCKED,
				message: 'Automated clients are not allowed.',
			});
			return;
		}

		const ip = this.getClientIp(req);
		const limit = this.isBillsMutationRoute(method, path)
			? this.appConfig.rateLimitBillsMutationMaxRequests
			: this.appConfig.rateLimitMaxRequests;
		const windowMs = this.appConfig.rateLimitWindowMs;
		const nowMs = Date.now();
		const key = `${ip}:${this.getBucket(method, path)}`;
		const state = this.bumpCounter(key, nowMs, windowMs);

		if (state.count > limit) {
			const retryAfterSec = Math.max(
				1,
				Math.ceil((state.resetAtMs - nowMs) / 1000),
			);
			res.setHeader('Retry-After', String(retryAfterSec));
			this.sendJson(res, 429, {
				code: ERROR_CODES.RATE_LIMITED,
				message: 'Too many requests. Try again later.',
			});
			return;
		}

		this.cleanupExpired(nowMs);
		next();
	}

	private getPath(url?: string): string {
		if (!url) return '/';
		const index = url.indexOf('?');
		return index === -1 ? url : url.slice(0, index);
	}

	private getHeader(req: IncomingMessage, name: string): string {
		const raw = req.headers[name];
		if (Array.isArray(raw)) return raw[0] ?? '';
		return raw ?? '';
	}

	private getClientIp(req: IncomingMessage): string {
		const forwardedFor = this.getHeader(req, 'x-forwarded-for')
			.split(',')
			.map((value) => value.trim())
			.find(Boolean);
		const realIp = this.getHeader(req, 'x-real-ip').trim();
		const remote = req.socket.remoteAddress ?? '';
		return forwardedFor || realIp || remote || 'unknown';
	}

	private isBillsMutationRoute(method: string, path: string): boolean {
		if (method !== 'POST') return false;
		return (
			path === '/api/bills' ||
			(path.startsWith('/api/bills/') && path.endsWith('/retry'))
		);
	}

	private getBucket(method: string, path: string): string {
		if (this.isBillsMutationRoute(method, path)) {
			return 'bills-mutation';
		}
		return 'general';
	}

	private bumpCounter(
		key: string,
		nowMs: number,
		windowMs: number,
	): CounterState {
		const current = this.counters.get(key);
		if (!current || nowMs >= current.resetAtMs) {
			const fresh = { count: 1, resetAtMs: nowMs + windowMs };
			this.counters.set(key, fresh);
			return fresh;
		}

		current.count += 1;
		this.counters.set(key, current);
		return current;
	}

	private cleanupExpired(nowMs: number): void {
		this.cleanupTick += 1;
		if (this.cleanupTick % 100 !== 0) return;

		for (const [key, value] of this.counters.entries()) {
			if (nowMs >= value.resetAtMs) {
				this.counters.delete(key);
			}
		}
	}

	private isLikelyRobot(userAgent: string): boolean {
		const ua = userAgent.trim().toLowerCase();
		if (!ua) return true;
		return /(bot|crawl|spider|slurp|scrapy|headless|curl|wget|python-requests|postmanruntime)/.test(
			ua,
		);
	}

	private sendJson(
		res: ServerResponse,
		statusCode: number,
		payload: { code: string; message: string },
	): void {
		res.statusCode = statusCode;
		res.setHeader('Content-Type', 'application/json; charset=utf-8');
		res.end(JSON.stringify(payload));
	}
}
