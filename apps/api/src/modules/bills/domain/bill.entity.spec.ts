import { BadRequestException } from '@nestjs/common';
import { Bill } from './bill.entity';

describe('Bill Domain Entity', () => {
	describe('validateFile', () => {
		it('should pass for a valid PDF', () => {
			expect(() =>
				Bill.validateFile({
					filename: 'test.pdf',
					mimetype: 'application/pdf',
					buffer: Buffer.from('%PDF-1.7'),
				}),
			).not.toThrow();
		});

		it('should throw for empty buffer', () => {
			expect(() =>
				Bill.validateFile({
					filename: 'test.pdf',
					mimetype: 'application/pdf',
					buffer: Buffer.alloc(0),
				}),
			).toThrow(BadRequestException);
		});

		it('should throw for invalid mimetype', () => {
			expect(() =>
				Bill.validateFile({
					filename: 'test.png',
					mimetype: 'image/png',
					buffer: Buffer.from('%PDF-'),
				}),
			).toThrow(BadRequestException);
		});

		it('should throw for invalid PDF signature', () => {
			expect(() =>
				Bill.validateFile({
					filename: 'test.pdf',
					mimetype: 'application/pdf',
					buffer: Buffer.from('NOTAPDF'),
				}),
			).toThrow(BadRequestException);
		});

		it('should throw for empty filename', () => {
			expect(() =>
				Bill.validateFile({
					filename: ' ',
					mimetype: 'application/pdf',
					buffer: Buffer.from('%PDF-'),
				}),
			).toThrow(BadRequestException);
		});
	});
});
