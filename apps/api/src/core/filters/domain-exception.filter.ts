import {
	type ArgumentsHost,
	Catch,
	type ExceptionFilter,
	HttpStatus,
} from '@nestjs/common';
import { DomainError } from '@shared/domain-error';

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
	catch(exception: DomainError, host: ArgumentsHost) {
		const response = host.switchToHttp().getResponse();

		response.status(HttpStatus.BAD_REQUEST).json({
			code: exception.code,
			message: exception.message,
		});
	}
}
