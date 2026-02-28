import {
	type ArgumentsHost,
	BadRequestException,
	Catch,
	type ExceptionFilter,
	HttpException,
	HttpStatus,
} from '@nestjs/common';
import { DomainError } from '@shared/domain-error';

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
	private send(
		response: {
			status: (statusCode: number) => unknown;
			send?: (payload: unknown) => unknown;
			json?: (payload: unknown) => unknown;
		},
		statusCode: number,
		payload: unknown,
	) {
		response.status(statusCode);
		if (typeof response.send === 'function') {
			response.send(payload);
			return;
		}
		if (typeof response.json === 'function') {
			response.json(payload);
		}
	}

	catch(exception: unknown, host: ArgumentsHost) {
		if (host.getType() !== 'http') return;

		const http = host.switchToHttp();
		const response = http.getResponse();

		if (exception instanceof DomainError) {
			this.send(response, HttpStatus.BAD_REQUEST, {
				code: exception.code,
				message: exception.message,
			});
			return;
		}

		if (exception instanceof BadRequestException) {
			const body = exception.getResponse();
			if (typeof body === 'string') {
				this.send(response, HttpStatus.BAD_REQUEST, {
					code: 'VALIDATION_ERROR',
					message: body,
				});
				return;
			}

			this.send(response, HttpStatus.BAD_REQUEST, body);
			return;
		}

		if (exception instanceof HttpException) {
			const statusCode = exception.getStatus();
			const body = exception.getResponse();
			this.send(response, statusCode, body);
			return;
		}

		this.send(response, HttpStatus.INTERNAL_SERVER_ERROR, {
			code: 'INTERNAL_SERVER_ERROR',
			message: 'Internal server error.',
		});
	}
}
