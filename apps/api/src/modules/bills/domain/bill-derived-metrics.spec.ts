import { BillDerivedMetricsCalculator } from './bill-derived-metrics';
import type { NormalizedBillLlmData } from './bill-llm-extraction';

type NonNullNormalizedEnergyValue = {
	quantityKwh: number | null;
	valueBrl: number | null;
};

type NonNullNormalizedMunicipalContribution = {
	valueBrl: number | null;
};

type TestNormalizedBillLlmData = NormalizedBillLlmData & {
	electricEnergy: NonNullNormalizedEnergyValue;
	sceeeEnergyWithoutIcms: NonNullNormalizedEnergyValue;
	compensatedEnergyGdI: NonNullNormalizedEnergyValue;
	municipalPublicLightingContribution: NonNullNormalizedMunicipalContribution;
};

const createValidPayload = (): TestNormalizedBillLlmData => ({
	electricEnergy: { quantityKwh: 50, valueBrl: 41.235 },
	sceeeEnergyWithoutIcms: { quantityKwh: 476, valueBrl: 312.904 },
	compensatedEnergyGdI: { quantityKwh: 300.1239, valueBrl: 198.105 },
	municipalPublicLightingContribution: { valueBrl: 12.345 },
});

describe('BillDerivedMetricsCalculator', () => {
	it('computes formulas with expected rounding scales', () => {
		const result = BillDerivedMetricsCalculator.compute(createValidPayload());

		expect(result.energyConsumptionKwh).toBe(526);
		expect(result.compensatedEnergyKwh).toBe(300.124);
		expect(result.totalAmountWithoutGdBrl).toBe(366.48);
		expect(result.gdSavingsBrl).toBe(198.1);
	});

	it('propagates null for sum metrics if any operand is null', () => {
		const payload = createValidPayload();
		payload.sceeeEnergyWithoutIcms.valueBrl = null;
		payload.electricEnergy.quantityKwh = null;

		const result = BillDerivedMetricsCalculator.compute(payload);

		expect(result.energyConsumptionKwh).toBeNull();
		expect(result.totalAmountWithoutGdBrl).toBeNull();
	});

	it('propagates null for directly mapped metrics', () => {
		const payload = createValidPayload();
		payload.compensatedEnergyGdI.quantityKwh = null;
		payload.compensatedEnergyGdI.valueBrl = null;

		const result = BillDerivedMetricsCalculator.compute(payload);

		expect(result.compensatedEnergyKwh).toBeNull();
		expect(result.gdSavingsBrl).toBeNull();
	});
});
