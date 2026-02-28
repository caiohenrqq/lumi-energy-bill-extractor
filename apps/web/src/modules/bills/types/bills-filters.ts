export type BillsFilterMode = 'exact' | 'range';

export type BillsFilters = {
	customerNumber: string;
	mode: BillsFilterMode;
	exactMonth: string;
	fromMonth: string;
	toMonth: string;
};

export const defaultBillsFilters: BillsFilters = {
	customerNumber: '',
	mode: 'range',
	exactMonth: '',
	fromMonth: '',
	toMonth: '',
};
