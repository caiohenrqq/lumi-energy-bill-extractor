import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AppConfigService } from '@core/config/app/app-config.service';
import {
	ensureRequestId,
	resolveRequestIdFromHeader,
	sanitizeRequestId,
} from '@core/request-context/request-id.utils';
import type { Options } from 'pino-http';

export const createPinoHttpConfig = (
	appConfig: AppConfigService,
): Options<IncomingMessage, ServerResponse<IncomingMessage>> => {
	return {
		level: appConfig.logLevel,
		autoLogging: false,
		quietReqLogger: true,
		quietResLogger: true,
		base: {
			service: 'api',
			env: appConfig.nodeEnv,
			version: appConfig.appVersion,
		},
		timestamp: () => `,"time":"${new Date().toISOString()}"`,
		formatters: {
			level: (levelLabel) => ({ level: levelLabel }),
		},
		customAttributeKeys: {
			reqId: 'requestId',
		},
		transport: appConfig.isProduction
			? undefined
			: {
					target: 'pino-pretty',
					options: {
						colorize: true,
						singleLine: true,
						translateTime: 'SYS:standard',
						ignore: 'pid,hostname',
					},
				},
		genReqId: (
			req: IncomingMessage & { id?: unknown },
			res: ServerResponse<IncomingMessage>,
		): string => {
			const requestId =
				resolveRequestIdFromHeader(
					req.headers['x-request-id'] as string | string[] | undefined,
				) ??
				sanitizeRequestId(req.id) ??
				ensureRequestId(undefined);
			res.setHeader('x-request-id', requestId);
			return requestId;
		},
		redact: {
			paths: [
				'req.headers.authorization',
				'req.headers.cookie',
				'req.headers["set-cookie"]',
				'req.headers["x-api-key"]',
				'res.headers["set-cookie"]',
				'req.body.password',
				'req.body.token',
				'req.body.accessToken',
				'req.body.refreshToken',
			],
			remove: true,
		},
	};
};
