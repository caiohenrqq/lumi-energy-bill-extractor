# Requirements

### What We Are Building

We are building a REST API that:

- Receives energy bill PDFs.
- Sends the entire PDF to a multimodal LLM.
    - A multimodal LLM can process multiple input types (not only text). We use it because we need vision capabilities to handle scanned PDFs.
- Calculates derived variables based on extracted data.
- Persists all relevant information in a relational database.
- Exposes search and dashboard endpoints.

### Out of Scope

The following are explicitly out of scope:

- Scraping as an extraction method.
- Model training or fine-tuning.
- Front-end implementation (although API best practices must still be applied).

# Functional Requirements (FR)

### FR-01 — Upload & File Validation

- The API must accept file uploads via HTTP (`multipart/form-data`).
- Only PDF files are allowed.
- The system must reject:
    - Non-PDF files (validated by MIME type and/or file signature).
    - Empty files.
    - Files exceeding the configured size limit.
        - The limit must be configurable (e.g., `MAX_UPLOAD_MB`).

HTTP Status Codes:

- `400` — Invalid input.
- `413` — Payload too large.

### FR-02 — Multimodal LLM Processing

The system must send the following to the LLM provider (with document and vision support):

- The complete PDF file.
- A restrictive prompt requiring strict JSON output (Structured Output / JSON Mode).

The LLM must return exactly:

- `customer_number` ("Customer Number")
- `reference_month` (e.g., "SET/2024", "JAN/2026")
- `electric_energy`
    - `quantity_kwh`
    - `value_brl`
- `sceee_energy_without_icms`
    - `quantity_kwh`
    - `value_brl`
- `compensated_energy_gd_i`
    - `quantity_kwh`
    - `value_brl`
- `municipal_public_lighting_contribution`
    - `value_brl`

### FR-03 — LLM Response Validation & Reprocessing

The system must validate the LLM response:

- All required fields are present.
- Field types are correct (numbers and strings).
- Monetary values and kWh values are non-negative.
- Exception: `compensated_energy_gd_i.value_brl` may come negative in source bills because it is a credit line; the system must accept it and normalize it to absolute value for derived metrics.
- `reference_month` follows the expected format (`MMM/YYYY`) and may come in PT-BR or EN month tokens.

If the response is invalid:

- The system must store a processing error.
- The API must return the appropriate HTTP status code and error message.

The system must support reprocessing:

- Reprocessing is triggered only if enabled via configuration (e.g., `RETRY_LLM_IF_ERROR`).
- A maximum retry limit must be enforced (e.g., `RETRY_LLM_MAX_CHANCES`).

### FR-04 — Derived Calculations

Based on the extracted JSON:

- `energy_consumption_kwh` = `electric_energy.quantity_kwh` + `sceee_energy_without_icms.quantity_kwh`
- `compensated_energy_kwh` = `compensated_energy_gd_i.quantity_kwh`
- `total_amount_without_gd_brl` =
    - `electric_energy.value_brl` +
    - `sceee_energy_without_icms.value_brl` +
    - `municipal_public_lighting_contribution.value_brl`
- `gd_savings_brl` = `compensated_energy_gd_i.value_brl`
    - Use normalized absolute value when source compensation is negative.

### FR-05 — Persistence

The system must persist:

- Extracted structured data.
- Derived calculations.
- Upload metadata (original filename, hash, size).
- Processing status (e.g., `SUCCESS`, `FAILURE`) and related errors.

The system must be idempotent:

- The same bill (identified by PDF `sha256` hash) must not be stored more than once.

### FR-06 — Endpoint: Invoice Library with Filters

The endpoint must return processed invoices.

Supported filters:

- `customer_number`
- Period (month):

    - Range (`from`, `to`)
    - Exact `reference_month`

### FR-07 — Endpoint: Energy Results (kWh)

The endpoint must return:

- `energy_consumption_kwh`
- `compensated_energy_kwh`

Supported filters:

- Month (default filter).
- `customer_number` (optional).

### FR-08 — Endpoint: Financial Results (R$)

The endpoint must return:

- `total_amount_without_gd_brl`
- `gd_savings_brl`

Supported filters:

- Month (default filter).
- `customer_number` (optional).

### FR-09 — Pagination

All listing and dashboard endpoints must support pagination.

# Non-Functional Requirements (NFR)

### NFR-01 — Architecture & Code Quality

The system must enforce clear separation of concerns:

- Controller (HTTP layer)
- Service (use cases / business logic)
- Repository (database access)
- LLM Client (external provider integration)

Components must be testable and must not couple infrastructure concerns with business rules.

### NFR-02 — Observability

System logs must:

- Be structured and correlated by `request_id`.
- Record:
    - Processing duration.
    - Final status.
    - LLM provider and model used.
    - Summarized error information (without exposing PDF contents).
    - Token usage per attempt.

### NFR-03 — Performance

- Database indexes must exist for `customer_number` and `reference_month`.
- Dashboard queries must aggregate efficiently (e.g., grouping performed at the database level).

# Test Requirements (TR)

TR-01 — Unit Tests - Mock LLM service (no external calls)
- Test PDF validation
- Test JSON parsing and validation of LLM responses
- Test derived calculations (normal cases and edge cases)
- Test error handling when the LLM fails

TR-02 — Integration Tests - Routes tested with database in test mode
- Test insert operations
- Test filtering logic
- Test dashboard aggregations

# API Requirements

### Upload / Processing

`POST /api/bills`

- `multipart/form-data` with file field.
- Returns `201 Created` with invoice data and processing status.
- Idempotency enforced via SHA-256 hash of the PDF.

### List Invoices

`GET /api/bills?customerNumber=...&from=2024-09&to=2024-12&limit=...&cursor=...`

### Dashboards

`GET /api/dashboards/energy?customerNumber=...&from=...&to=...&groupBy=month`

`GET /api/dashboards/finance?customerNumber=...&from=...&to=...&groupBy=month`

# Prompt Output Requirements

### Expected Output Example

```json
{
    "customer_number": "7202210726",
    "reference_month": "SEP/2024",
    "electric_energy": { "quantity_kwh": 50, "value_brl": 41.23 },
    "sceee_energy_without_icms": { "quantity_kwh": 476, "value_brl": 312.90 },
    "compensated_energy_gd_i": { "quantity_kwh": 300, "value_brl": 198.10 },
    "municipal_public_lighting_contribution": { "value_brl": 12.34 }
}
```

### Output Rules

- All numeric values must be valid JSON numbers (no currency symbols, no decimal comma).
- If a field does not exist in the PDF, it must be returned as `null`.
- No extra fields are allowed.
- The output must be strictly valid JSON (no comments or trailing commas).
