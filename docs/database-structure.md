# Database Structure

Our goal is to support PDF uploads, LLM extraction, derived calculations, filtering, dashboard aggregation, retries, and observability.

_The structure assumes **PostgreSQL** but is compatible with any relational database._

_This document assumes that you already read `requirements.md`._

# Tables Overview

The system uses two core tables:

- `invoices`
- `llm_attempts`

This separation keeps domain data (`invoice`) isolated from processing concerns (LLM retries and observability).

# Table: `invoices`

Represents a processed energy bill. One row equals one uploaded PDF.

### Why?

- Store upload metadata
- Store extracted structured data
- Store derived metrics
- Track processing status
- Support filtering and aggregation queries

## Columns

### Identification and Idempotency

- `id` (UUID, Primary Key)
- `sha256` (TEXT, UNIQUE, NOT NULL)
    - Prevents duplicate invoices (FR-05)

### Upload Metadata

- `original_filename` (TEXT, NOT NULL)
- `file_size_bytes` (BIGINT, NOT NULL)
- `mime_type` (TEXT)
- `storage_key` (TEXT)
    - Path or object key where the PDF is stored

### Extracted Fields (LLM Output)

- `numero_cliente` (TEXT)
- `mes_referencia` (TEXT)
    - Example: SET/2024
- `mes_referencia_date` (DATE)
    - Normalized month (e.g., 2024-09-01) used for filtering and grouping
- `extracted_json` (JSONB)
    - Raw structured JSON returned by the LLM
    - Stored for traceability and debugging

### Derived Calculations (FR-04)

- `consumo_energia_kwh` (NUMERIC(14,3))
- `energia_compensada_kwh` (NUMERIC(14,3))
- `valor_total_sem_gd_rs` (NUMERIC(14,2))
- `economia_gd_rs` (NUMERIC(14,2))

These values are computed only after the LLM response is validated.

### Processing Status

- `status` (TEXT, NOT NULL)
    - Allowed values: PENDING, SUCCESS, FAILURE
- `last_error_code` (TEXT)
- `last_error_message` (TEXT)

### Timestamps

- `created_at` (TIMESTAMPTZ, NOT NULL)
- `updated_at` (TIMESTAMPTZ, NOT NULL)

# Table: `llm_attempts`

Represents each attempt to process an invoice using an LLM.

### Why?

- Track retries (FR-03)
- Record token usage (NFR-02)
- Store provider/model metadata
- Support debugging and observability

## Columns

- `id` (UUID, Primary Key)
- `invoice_id` (UUID, Foreign Key → `invoices`.`id`, ON DELETE CASCADE)
- `attempt_number` (INT, NOT NULL)
    - Sequential retry number

### Provider Information

- `provider` (TEXT, NOT NULL)
- `model` (TEXT, NOT NULL)

### Observability Data (NFR-02)

- `request_id` (TEXT)
- `duration_ms` (INT)
- `tokens_input` (INT)
- `tokens_output` (INT)

### Result

- `status` (TEXT, NOT NULL)
    - Allowed values: SUCCESS, FAILURE
- `error_code` (TEXT)
- `error_message` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL)

### Constraints

- UNIQUE (`invoice_id`, `attempt_number`)
    - Prevents duplicate retry numbers

# Indexing Strategy (NFR-03)

Required indexes:

- UNIQUE index on `invoices`.`sha256`
- Index on `invoices`.`numero_cliente`
- Index on `invoices`.`mes_referencia_date`
- Composite index on (`numero_cliente`, `mes_referencia_date`)
- Index on `invoices`.`created_at` (for pagination)

These indexes ensure:

- Efficient filtering by client
- Fast range queries by month
- Scalable dashboard aggregation
- Stable pagination performance

# Dashboard Aggregation Strategy

Energy dashboard queries must:

- Filter by `status` = SUCCESS
- Optionally filter by `numero_cliente`
- Filter by `mes_referencia_date` range
- GROUP BY `mes_referencia_date`
- SUM(`consumo_energia_kwh`)
- SUM(`energia_compensada_kwh`)

Financial dashboard queries must:

- Use the same filtering strategy
- GROUP BY `mes_referencia_date`
- SUM(`valor_total_sem_gd_rs`)
- SUM(`economia_gd_rs`)

All aggregation must happen at the database level, not in application memory.