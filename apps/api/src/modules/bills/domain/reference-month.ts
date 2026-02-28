const MONTHS = {
	JAN: 1,
	FEV: 2,
	FEB: 2,
	MAR: 3,
	ABR: 4,
	APR: 4,
	MAI: 5,
	MAY: 5,
	JUN: 6,
	JUL: 7,
	AGO: 8,
	AUG: 8,
	SET: 9,
	SEP: 9,
	OUT: 10,
	OCT: 10,
	NOV: 11,
	DEZ: 12,
	DEC: 12,
} as const;

export const parseReferenceMonthToUtcDate = (
	referenceMonth: string,
): Date | null => {
	const match = referenceMonth
		.trim()
		.toUpperCase()
		.match(/^([A-Z]{3})\/(\d{4})$/);
	if (!match) return null;

	const [, monthToken, yearText] = match;
	const month = MONTHS[monthToken as keyof typeof MONTHS];
	if (!month) return null;

	return new Date(Date.UTC(Number(yearText), month - 1, 1));
};

export const parseYearMonthToUtcDate = (yearMonth: string): Date | null => {
	const match = yearMonth.trim().match(/^(\d{4})-(\d{2})$/);
	if (!match) return null;

	const [, yearText, monthText] = match;
	const month = Number(monthText);
	if (month < 1 || month > 12) return null;

	return new Date(Date.UTC(Number(yearText), month - 1, 1));
};

export const formatUtcDateAsDateOnly = (value: Date): string => {
	return value.toISOString().slice(0, 10);
};
