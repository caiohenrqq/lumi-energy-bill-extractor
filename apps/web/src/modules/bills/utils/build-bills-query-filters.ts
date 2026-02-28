import type { BillsFilters } from '../types/bills-filters';

const englishMonthTokens = [
	'JAN',
	'FEB',
	'MAR',
	'APR',
	'MAY',
	'JUN',
	'JUL',
	'AUG',
	'SEP',
	'OCT',
	'NOV',
	'DEC',
] as const;

const yearMonthToReferenceMonth = (yearMonth: string): string | null => {
	const match = yearMonth.trim().match(/^(\d{4})-(\d{2})$/);
	if (!match) return null;

	const [, yearText, monthText] = match;
	const monthIndex = Number(monthText) - 1;
	if (monthIndex < 0 || monthIndex >= englishMonthTokens.length) return null;
	return `${englishMonthTokens[monthIndex]}/${yearText}`;
};

export type BillsQueryFilters = {
	customerNumber?: string;
	referenceMonth?: string;
	from?: string;
	to?: string;
};

export const buildBillsQueryFilters = (
	filters: BillsFilters,
): BillsQueryFilters => {
	const customerNumber = filters.customerNumber.trim();
	const normalizedCustomerNumber =
		customerNumber.length > 0 ? customerNumber : undefined;

	if (filters.mode === 'exact') {
		const referenceMonth = yearMonthToReferenceMonth(filters.exactMonth);
		return {
			customerNumber: normalizedCustomerNumber,
			referenceMonth: referenceMonth ?? undefined,
		};
	}

	const from = filters.fromMonth.trim();
	const to = filters.toMonth.trim();

	return {
		customerNumber: normalizedCustomerNumber,
		from: from.length > 0 ? from : undefined,
		to: to.length > 0 ? to : undefined,
	};
};
