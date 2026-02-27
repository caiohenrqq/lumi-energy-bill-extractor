import { ERROR_CODES } from '@shared/constants/error-codes';
import { DomainError } from '@shared/domain-error';

export type BillFileValidatorInput = {
	filename: string;
	mimetype: string;
	buffer: Buffer;
};

export const Bill = {
	validateFile(input: BillFileValidatorInput): void {
		if (input.buffer.length === 0) {
			throw new DomainError('Uploaded file is empty.', ERROR_CODES.EMPTY_FILE);
		}

		if (input.mimetype !== 'application/pdf') {
			throw new DomainError(
				'Only PDF files are allowed.',
				ERROR_CODES.INVALID_FILE_TYPE,
			);
		}

		const signature = input.buffer.subarray(0, 5).toString('ascii');
		if (signature !== '%PDF-') {
			throw new DomainError(
				'Invalid PDF signature.',
				ERROR_CODES.INVALID_FILE_TYPE,
			);
		}

		if (!input.filename.trim()) {
			throw new DomainError(
				'File name is required.',
				ERROR_CODES.VALIDATION_ERROR,
			);
		}
	},
} as const;
