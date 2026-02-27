export const BILLS_EXTRACTION_SCHEMA = {
	type: 'object',
	additionalProperties: false,
	required: [
		'customer_number',
		'reference_month',
		'electric_energy',
		'sceee_energy_without_icms',
		'compensated_energy_gd_i',
		'municipal_public_lighting_contribution',
	],
	properties: {
		customer_number: {
			type: ['string', 'null'],
		},
		reference_month: {
			type: ['string', 'null'],
		},
		electric_energy: {
			type: ['object', 'null'],
			additionalProperties: false,
			required: ['quantity_kwh', 'value_brl'],
			properties: {
				quantity_kwh: { type: ['number', 'null'] },
				value_brl: { type: ['number', 'null'] },
			},
		},
		sceee_energy_without_icms: {
			type: ['object', 'null'],
			additionalProperties: false,
			required: ['quantity_kwh', 'value_brl'],
			properties: {
				quantity_kwh: { type: ['number', 'null'] },
				value_brl: { type: ['number', 'null'] },
			},
		},
		compensated_energy_gd_i: {
			type: ['object', 'null'],
			additionalProperties: false,
			required: ['quantity_kwh', 'value_brl'],
			properties: {
				quantity_kwh: { type: ['number', 'null'] },
				value_brl: { type: ['number', 'null'] },
			},
		},
		municipal_public_lighting_contribution: {
			type: ['object', 'null'],
			additionalProperties: false,
			required: ['value_brl'],
			properties: {
				value_brl: { type: ['number', 'null'] },
			},
		},
	},
} as const;
