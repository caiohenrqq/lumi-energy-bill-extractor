import { Injectable, type NestMiddleware } from '@nestjs/common';
import { RequestContextService } from './request-context.service';
import {
	ensureRequestId,
	resolveRequestIdFromHeader,
	sanitizeRequestId,
} from './request-id.utils';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
	constructor(private readonly requestContext: RequestContextService) {}

	use(
		req: { id?: string; headers: Record<string, unknown> },
		res: { header?: (name: string, value: string) => unknown } & {
			setHeader?: (name: string, value: string) => unknown;
		},
		next: () => void,
	) {
		const requestId =
			resolveRequestIdFromHeader(
				req.headers['x-request-id'] as string | string[] | undefined,
			) ??
			sanitizeRequestId(req.id) ??
			ensureRequestId(undefined);

		req.headers['x-request-id'] = requestId;
		req.id = requestId;

		if (typeof res.header === 'function') {
			res.header('x-request-id', requestId);
		} else if (typeof res.setHeader === 'function') {
			res.setHeader('x-request-id', requestId);
		}

		this.requestContext.runWithRequestId(requestId, next);
	}
}
