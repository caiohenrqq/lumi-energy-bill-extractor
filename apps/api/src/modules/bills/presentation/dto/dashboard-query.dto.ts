export type DashboardQueryDto = {
	customerNumber?: string;
	from?: string;
	to?: string;
	referenceMonth?: string;
	groupBy?: string;
	limit?: string;
	cursor?: string;
};
