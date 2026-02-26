import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';

export type BillFileValidatorInput = {
	filename: string;
	mimetype: string;
	buffer: Buffer;
};

export const Bill = {
	validateFile(input: BillFileValidatorInput): void {
		if (input.buffer.length === 0) {
			throw new BadRequestException({
				code: ERROR_CODES.EMPTY_FILE,
				message: 'Uploaded file is empty.',
			});
		}

		if (input.mimetype !== 'application/pdf') {
			throw new BadRequestException({
				code: ERROR_CODES.INVALID_FILE_TYPE,
				message: 'Only PDF files are allowed.',
			});
		}

		const signature = input.buffer.subarray(0, 5).toString('ascii');
		if (signature !== '%PDF-') {
			throw new BadRequestException({
				code: ERROR_CODES.INVALID_FILE_TYPE,
				message: 'Invalid PDF signature.',
			});
		}

		if (!input.filename.trim()) {
			throw new BadRequestException({
				code: ERROR_CODES.VALIDATION_ERROR,
				message: 'File name is required.',
			});
		}
	},
} as const;
