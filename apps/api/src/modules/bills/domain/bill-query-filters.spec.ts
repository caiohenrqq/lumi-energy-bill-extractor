import {
	encodeDashboardCursor,
	encodeListBillsCursor,
	parseDashboardQuery,
	parseListBillsQuery,
} from '@modules/bills/domain/bill-query-filters';
import { BadRequestException } from '@nestjs/common';

describe('BillQueryFilters', () => {
	it('parses list query with range filters', () => {
		const result = parseListBillsQuery({
			customerNumber: ' 123 ',
			from: '2026-01',
			to: '2026-02',
			limit: '10',
		});

		expect(result.customerNumber).toBe('123');
		expect(result.fromReferenceMonthDate?.toISOString()).toBe(
			'2026-01-01T00:00:00.000Z',
		);
		expect(result.toReferenceMonthDate?.toISOString()).toBe(
			'2026-02-01T00:00:00.000Z',
		);
		expect(result.limit).toBe(10);
	});

	it('parses dashboard query with default groupBy month', () => {
		const result = parseDashboardQuery({});
		expect(result.groupBy).toBe('month');
		expect(result.limit).toBe(20);
	});

	it('rejects conflicting referenceMonth and range filters', () => {
		expect(() =>
			parseListBillsQuery({
				referenceMonth: 'JAN/2026',
				from: '2026-01',
			}),
		).toThrow(BadRequestException);
	});

	it('encodes and decodes list cursor', () => {
		const encoded = encodeListBillsCursor({
			createdAt: new Date('2026-01-01T00:00:00.000Z'),
			id: 'id-1',
		});

		const parsed = parseListBillsQuery({ cursor: encoded ?? undefined });
		expect(parsed.cursor).toEqual({
			createdAt: new Date('2026-01-01T00:00:00.000Z'),
			id: 'id-1',
		});
	});

	it('encodes and decodes dashboard cursor', () => {
		const encoded = encodeDashboardCursor({
			referenceMonthDate: new Date('2026-01-01T00:00:00.000Z'),
		});

		const parsed = parseDashboardQuery({ cursor: encoded ?? undefined });
		expect(parsed.cursor).toEqual({
			referenceMonthDate: new Date('2026-01-01T00:00:00.000Z'),
		});
	});
});
