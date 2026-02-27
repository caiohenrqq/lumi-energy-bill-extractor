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
		customAttributeKeys: {
			reqId: 'request_id',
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
				'req.headers["x-api-key"]',
				'res.headers["set-cookie"]',
			],
			remove: true,
		},
	};
};
