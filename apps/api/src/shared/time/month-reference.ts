export const PT_BR_MONTHS = {
	JAN: 1,
	FEV: 2,
	MAR: 3,
	ABR: 4,
	MAI: 5,
	JUN: 6,
	JUL: 7,
	AGO: 8,
	SET: 9,
	OUT: 10,
	NOV: 11,
	DEZ: 12,
} as const;

export const MES_REFERENCIA_REGEX =
	/^(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/\d{4}$/;
