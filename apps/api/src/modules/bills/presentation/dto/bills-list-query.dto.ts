export type ListBillsQueryDto = {
	customerNumber?: string;
	from?: string;
	to?: string;
	referenceMonth?: string;
	limit?: string;
	cursor?: string;
};
