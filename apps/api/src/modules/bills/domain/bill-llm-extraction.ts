import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@shared/constants/error-codes';
import { z } from 'zod';

const energyValueSchema = z
	.object({
		quantity_kwh: z.number().nullable(),
		value_brl: z.number().nullable(),
	})
	.strict()
	.nullable();

const municipalContributionSchema = z
	.object({
		value_brl: z.number().nullable(),
	})
	.strict()
	.nullable();

const billLlmExtractionSchema = z
	.object({
		customer_number: z.string().nullable(),
		reference_month: z.string().nullable(),
		electric_energy: energyValueSchema,
		sceee_energy_without_icms: energyValueSchema,
		compensated_energy_gd_i: energyValueSchema,
		municipal_public_lighting_contribution: municipalContributionSchema,
	})
	.strict();
export type BillLlmExtractionPayload = z.infer<typeof billLlmExtractionSchema>;

export type NormalizedEnergyValue = {
	quantityKwh: number | null;
	valueBrl: number | null;
};

export type NormalizedMunicipalContribution = {
	valueBrl: number | null;
};

export type NormalizedBillLlmData = {
	electricEnergy: NormalizedEnergyValue | null;
	sceeeEnergyWithoutIcms: NormalizedEnergyValue | null;
	compensatedEnergyGdI: NormalizedEnergyValue | null;
	municipalPublicLightingContribution: NormalizedMunicipalContribution | null;
};

const EN_MONTHS = {
	JAN: 1,
	FEB: 2,
	MAR: 3,
	APR: 4,
	MAY: 5,
	JUN: 6,
	JUL: 7,
	AUG: 8,
	SEP: 9,
	OCT: 10,
	NOV: 11,
	DEC: 12,
} as const;

const assertNonNegative = (value: number | null, field: string): void => {
	if (value !== null && value < 0) {
		throw new BadRequestException({
			code: ERROR_CODES.LLM_INVALID_RESPONSE,
			message: `Field "${field}" must be non-negative.`,
		});
	}
};

const normalizeReferenceMonthDate = (referenceMonth: string): Date => {
	const match = referenceMonth
		.trim()
		.toUpperCase()
		.match(/^([A-Z]{3})\/(\d{4})$/);
	if (!match) {
		throw new BadRequestException({
			code: ERROR_CODES.LLM_INVALID_RESPONSE,
			message: 'Invalid reference_month format. Expected MMM/YYYY.',
		});
	}

	const [, monthToken, yearText] = match;
	const month = EN_MONTHS[monthToken as keyof typeof EN_MONTHS];
	if (!month) {
		throw new BadRequestException({
			code: ERROR_CODES.LLM_INVALID_RESPONSE,
			message:
				'Invalid reference_month month token. Expected English MMM abbreviation.',
		});
	}

	return new Date(Date.UTC(Number(yearText), month - 1, 1));
};

export type ValidatedBillLlmExtraction = {
	customerNumber: string | null;
	referenceMonth: string;
	referenceMonthDate: Date;
	extractedJson: Record<string, unknown>;
	normalized: NormalizedBillLlmData;
};

const normalizeEnergyValue = (
	value: BillLlmExtractionPayload['electric_energy'],
): NormalizedEnergyValue | null => {
	if (value === null) {
		return null;
	}

	return {
		quantityKwh: value.quantity_kwh,
		valueBrl: value.value_brl,
	};
};

const normalizeCompensatedEnergyValue = (
	value: BillLlmExtractionPayload['compensated_energy_gd_i'],
): NormalizedEnergyValue | null => {
	if (value === null) {
		return null;
	}

	return {
		quantityKwh: value.quantity_kwh,
		// GD compensation can appear negative on bills because it is a credit line.
		valueBrl: value.value_brl === null ? null : Math.abs(value.value_brl),
	};
};

const normalizeMunicipalContribution = (
	value: BillLlmExtractionPayload['municipal_public_lighting_contribution'],
): NormalizedMunicipalContribution | null => {
	if (value === null) {
		return null;
	}

	return {
		valueBrl: value.value_brl,
	};
};

export const BillLlmExtraction = {
	validateAndNormalize(raw: unknown): ValidatedBillLlmExtraction {
		const parsedResult = billLlmExtractionSchema.safeParse(raw);
		if (!parsedResult.success) {
			throw new BadRequestException({
				code: ERROR_CODES.LLM_INVALID_RESPONSE,
				message: 'LLM payload does not match expected schema.',
			});
		}

		const parsed = parsedResult.data;
		if (!parsed.reference_month) {
			throw new BadRequestException({
				code: ERROR_CODES.LLM_INVALID_RESPONSE,
				message: 'reference_month is required.',
			});
		}

		assertNonNegative(
			parsed.electric_energy?.quantity_kwh ?? null,
			'electric_energy.quantity_kwh',
		);
		assertNonNegative(
			parsed.electric_energy?.value_brl ?? null,
			'electric_energy.value_brl',
		);
		assertNonNegative(
			parsed.sceee_energy_without_icms?.quantity_kwh ?? null,
			'sceee_energy_without_icms.quantity_kwh',
		);
		assertNonNegative(
			parsed.sceee_energy_without_icms?.value_brl ?? null,
			'sceee_energy_without_icms.value_brl',
		);
		assertNonNegative(
			parsed.compensated_energy_gd_i?.quantity_kwh ?? null,
			'compensated_energy_gd_i.quantity_kwh',
		);
		assertNonNegative(
			parsed.municipal_public_lighting_contribution?.value_brl ?? null,
			'municipal_public_lighting_contribution.value_brl',
		);

		return {
			customerNumber: parsed.customer_number,
			referenceMonth: parsed.reference_month,
			referenceMonthDate: normalizeReferenceMonthDate(parsed.reference_month),
			extractedJson: parsed as Record<string, unknown>,
			normalized: {
				electricEnergy: normalizeEnergyValue(parsed.electric_energy),
				sceeeEnergyWithoutIcms: normalizeEnergyValue(
					parsed.sceee_energy_without_icms,
				),
				compensatedEnergyGdI: normalizeCompensatedEnergyValue(
					parsed.compensated_energy_gd_i,
				),
				municipalPublicLightingContribution: normalizeMunicipalContribution(
					parsed.municipal_public_lighting_contribution,
				),
			},
		};
	},
} as const;
