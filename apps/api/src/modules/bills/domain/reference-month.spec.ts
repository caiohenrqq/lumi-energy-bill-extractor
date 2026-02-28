import {
	formatUtcDateAsDateOnly,
	parseReferenceMonthToUtcDate,
	parseYearMonthToUtcDate,
} from './reference-month';

describe('ReferenceMonth', () => {
	describe('parseReferenceMonthToUtcDate', () => {
		it('parses MMM/YYYY to first day of month in UTC', () => {
			const result = parseReferenceMonthToUtcDate('jan/2026');

			expect(result?.toISOString()).toBe('2026-01-01T00:00:00.000Z');
		});

		it('parses Portuguese month token (SET/YYYY)', () => {
			const result = parseReferenceMonthToUtcDate('SET/2024');

			expect(result?.toISOString()).toBe('2024-09-01T00:00:00.000Z');
		});

		it('returns null for invalid format', () => {
			expect(parseReferenceMonthToUtcDate('2026-01')).toBeNull();
		});

		it('returns null for unknown month token', () => {
			expect(parseReferenceMonthToUtcDate('ABC/2026')).toBeNull();
		});
	});

	describe('parseYearMonthToUtcDate', () => {
		it('parses YYYY-MM to first day of month in UTC', () => {
			const result = parseYearMonthToUtcDate('2026-02');

			expect(result?.toISOString()).toBe('2026-02-01T00:00:00.000Z');
		});

		it('returns null for out-of-range month', () => {
			expect(parseYearMonthToUtcDate('2026-13')).toBeNull();
		});
	});

	describe('formatUtcDateAsDateOnly', () => {
		it('formats UTC date as YYYY-MM-DD', () => {
			const result = formatUtcDateAsDateOnly(
				new Date('2026-02-01T00:00:00.000Z'),
			);

			expect(result).toBe('2026-02-01');
		});
	});
});
