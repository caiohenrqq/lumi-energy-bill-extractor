import type { MultipartFile } from '@fastify/multipart';
import {
	BadRequestException,
	createParamDecorator,
	type ExecutionContext,
	PayloadTooLargeException,
} from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';

export type UploadedFile = {
	filename: string;
	mimetype: string;
	buffer: Buffer;
};

type MultipartRequest = {
	file(): Promise<MultipartFile | undefined>;
};

export const FileUpload = createParamDecorator(
	async (_data: unknown, ctx: ExecutionContext): Promise<UploadedFile> => {
		const req = ctx.switchToHttp().getRequest<MultipartRequest>();

		let file: MultipartFile | undefined;
		try {
			file = await req.file();
		} catch {
			throw new PayloadTooLargeException({
				code: ERROR_CODES.FILE_TOO_LARGE,
				message: 'File exceeds upload size limit.',
			});
		}

		if (!file) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'File field is required.',
			});
		}

		if (file.fieldname !== 'file') {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'Expected multipart field "file".',
			});
		}

		let buffer: Buffer;
		try {
			buffer = await file.toBuffer();
		} catch {
			throw new PayloadTooLargeException({
				code: ERROR_CODES.FILE_TOO_LARGE,
				message: 'File exceeds upload size limit.',
			});
		}

		if (file.file.truncated) {
			throw new PayloadTooLargeException({
				code: ERROR_CODES.FILE_TOO_LARGE,
				message: 'File exceeds upload size limit.',
			});
		}

		return {
			filename: file.filename,
			mimetype: file.mimetype,
			buffer,
		};
	},
);
