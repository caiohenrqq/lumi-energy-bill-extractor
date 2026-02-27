export const BILLS_EXTRACTION_PROMPT = `
Extract bill data and return strict JSON only.

Rules:
- Return exactly the schema fields, with no extra fields.
- Return numeric values as JSON numbers.
- Use null for missing values.
- reference_month must use English MMM/YYYY abbreviations (e.g., JAN/2026, SEP/2026).
- Do not return markdown or explanations.
`.trim();
