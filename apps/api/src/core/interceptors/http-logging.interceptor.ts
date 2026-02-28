import { AppConfigService } from '@core/config/app/app-config.service';
import {
	normalizeHttpError,
	resolveRequestIp,
	resolveRequestRoute,
	resolveRequestUserAgent,
	resolveUserContext,
} from '@core/logger/http-log.utils';
import { RequestContextService } from '@core/request-context/request-context.service';
import {
	CallHandler,
	ExecutionContext,
	HttpException,
	Injectable,
	type NestInterceptor,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { catchError, finalize, throwError } from 'rxjs';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
	constructor(
		private readonly requestContext: RequestContextService,
		private readonly appConfig: AppConfigService,
		private readonly logger: PinoLogger,
	) {}

	intercept(context: ExecutionContext, next: CallHandler) {
		if (context.getType() !== 'http') return next.handle();

		const httpContext = context.switchToHttp();
		const req = httpContext.getRequest();
		const res = httpContext.getResponse();
		const startedAt = Date.now();
		let capturedError: unknown = null;

		return next.handle().pipe(
			catchError((error) => {
				capturedError = error;
				return throwError(() => error);
			}),
			finalize(() => {
				const requestId = this.requestContext.getRequestId() ?? req.id ?? null;
				const durationMs = Date.now() - startedAt;
				const errorStatusCode =
					capturedError instanceof HttpException
						? capturedError.getStatus()
						: null;
				const statusCode =
					errorStatusCode ??
					(typeof res.statusCode === 'number' ? res.statusCode : 500);
				const method = req.method ?? 'UNKNOWN';
				const route = resolveRequestRoute(req);
				const ip = resolveRequestIp(req);
				const userAgent = resolveRequestUserAgent(req);
				const { userId, accountId } = resolveUserContext(req);

				const basePayload = {
					requestId,
					method,
					route,
					statusCode,
					durationMs,
					userId,
					accountId,
					ip,
					userAgent,
				};

				if (capturedError && statusCode >= 500) {
					this.logger.error(
						{
							event: 'http.request.fail',
							...basePayload,
							...normalizeHttpError(capturedError, { includeStack: true }),
						},
						'HTTP request failed.',
					);
					return;
				}

				if (capturedError && statusCode >= 400) {
					this.logger.warn(
						{
							event: 'http.request.fail',
							...basePayload,
							...normalizeHttpError(capturedError, { includeStack: false }),
						},
						'HTTP request failed.',
					);
					return;
				}

				if (Math.random() > this.appConfig.requestSuccessLogSampleRate) return;

				this.logger.info(
					{
						event: 'http.request',
						...basePayload,
					},
					'HTTP request completed.',
				);
			}),
		);
	}
}
