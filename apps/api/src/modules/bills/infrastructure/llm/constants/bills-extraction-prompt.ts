export const BILLS_EXTRACTION_PROMPT = `
Extract values from this Portuguese electricity bill.

Map labels:
- "No DO CLIENTE" -> customer_number
- "Mês de referência" or "Referente a" -> reference_month (English MMM/YYYY, e.g. JAN/2026)
- "Energia Elétrica" -> electric_energy
- "Energia SCEE s/ ICMS" or "Energia SCEEE s/ICMS" -> sceee_energy_without_icms
- "Energia compensada GD I" -> compensated_energy_gd_i
- "Contrib Ilum Publica Municipal" -> municipal_public_lighting_contribution

Return strict JSON only, no markdown/text.
Use JSON numbers (normalize BR format like 1.234,56 -> 1234.56).
Use null when missing or unreadable. Do not guess.
`.trim();
