import type { NormalizedBillLlmData } from './bill-llm-extraction';

export type BillDerivedMetrics = {
	energyConsumptionKwh: number | null;
	compensatedEnergyKwh: number | null;
	totalAmountWithoutGdBrl: number | null;
	gdSavingsBrl: number | null;
};

const roundToScale = (value: number, scale: number): number =>
	Number(value.toFixed(scale));

const sumNullable = (
	values: Array<number | null>,
	scale: number,
): number | null => {
	let total = 0;
	for (const value of values) {
		if (value === null) return null;

		total += value;
	}

	return roundToScale(total, scale);
};

const roundNullable = (value: number | null, scale: number): number | null => {
	if (value === null) return null;

	return roundToScale(value, scale);
};

export const BillDerivedMetricsCalculator = {
	compute(payload: NormalizedBillLlmData): BillDerivedMetrics {
		return {
			energyConsumptionKwh: sumNullable(
				[
					payload.electricEnergy?.quantityKwh ?? null,
					payload.sceeeEnergyWithoutIcms?.quantityKwh ?? null,
				],
				3,
			),
			compensatedEnergyKwh: roundNullable(
				payload.compensatedEnergyGdI?.quantityKwh ?? null,
				3,
			),
			totalAmountWithoutGdBrl: sumNullable(
				[
					payload.electricEnergy?.valueBrl ?? null,
					payload.sceeeEnergyWithoutIcms?.valueBrl ?? null,
					payload.municipalPublicLightingContribution?.valueBrl ?? null,
				],
				2,
			),
			gdSavingsBrl: roundNullable(
				payload.compensatedEnergyGdI?.valueBrl ?? null,
				2,
			),
		};
	},
} as const;
