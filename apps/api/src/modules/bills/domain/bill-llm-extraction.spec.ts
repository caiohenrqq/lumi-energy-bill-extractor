import { DomainError } from '@shared/domain-error';
import { BillLlmExtraction } from './bill-llm-extraction';

const createValidPayload = () => ({
	customer_number: '123',
	reference_month: 'JAN/2026',
	electric_energy: { quantity_kwh: 10, value_brl: 20 },
	sceee_energy_without_icms: { quantity_kwh: 2, value_brl: 3 },
	compensated_energy_gd_i: { quantity_kwh: 1, value_brl: 1 },
	municipal_public_lighting_contribution: { value_brl: 5 },
});

describe('BillLlmExtraction', () => {
	it('validates and normalizes a valid payload', () => {
		const result = BillLlmExtraction.validateAndNormalize(createValidPayload());

		expect(result.customerNumber).toBe('123');
		expect(result.referenceMonth).toBe('JAN/2026');
		expect(result.referenceMonthDate.toISOString()).toBe(
			'2026-01-01T00:00:00.000Z',
		);
		expect(result.normalized).toEqual({
			electricEnergy: { quantityKwh: 10, valueBrl: 20 },
			sceeeEnergyWithoutIcms: { quantityKwh: 2, valueBrl: 3 },
			compensatedEnergyGdI: { quantityKwh: 1, valueBrl: 1 },
			municipalPublicLightingContribution: { valueBrl: 5 },
		});
	});

	it('throws for extra fields', () => {
		expect(() =>
			BillLlmExtraction.validateAndNormalize({
				...createValidPayload(),
				extra: 'field',
			}),
		).toThrow(DomainError);
	});

	it('throws for negative values', () => {
		expect(() =>
			BillLlmExtraction.validateAndNormalize({
				...createValidPayload(),
				electric_energy: { quantity_kwh: -1, value_brl: 20 },
			}),
		).toThrow(DomainError);
	});

	it('throws for invalid reference month format', () => {
		expect(() =>
			BillLlmExtraction.validateAndNormalize({
				...createValidPayload(),
				reference_month: '2026-01',
			}),
		).toThrow(DomainError);
	});

	it('accepts Portuguese reference month token and normalizes date', () => {
		const result = BillLlmExtraction.validateAndNormalize({
			...createValidPayload(),
			reference_month: 'SET/2024',
		});

		expect(result.referenceMonth).toBe('SET/2024');
		expect(result.referenceMonthDate.toISOString()).toBe(
			'2024-09-01T00:00:00.000Z',
		);
	});

	it('normalizes negative compensated GD value as positive credit', () => {
		const result = BillLlmExtraction.validateAndNormalize({
			...createValidPayload(),
			compensated_energy_gd_i: { quantity_kwh: 300, value_brl: -1044.37 },
		});

		expect(result.extractedJson).toMatchObject({
			compensated_energy_gd_i: {
				value_brl: -1044.37,
			},
		});
		expect(result.normalized.compensatedEnergyGdI).toEqual({
			quantityKwh: 300,
			valueBrl: 1044.37,
		});
	});

	it('accepts nullable extraction fields when schema-compliant', () => {
		const result = BillLlmExtraction.validateAndNormalize({
			...createValidPayload(),
			customer_number: null,
			electric_energy: null,
			sceee_energy_without_icms: {
				quantity_kwh: null,
				value_brl: null,
			},
			compensated_energy_gd_i: null,
			municipal_public_lighting_contribution: {
				value_brl: null,
			},
		});

		expect(result.customerNumber).toBeNull();
		expect(result.normalized).toEqual({
			electricEnergy: null,
			sceeeEnergyWithoutIcms: {
				quantityKwh: null,
				valueBrl: null,
			},
			compensatedEnergyGdI: null,
			municipalPublicLightingContribution: {
				valueBrl: null,
			},
		});
	});
});
