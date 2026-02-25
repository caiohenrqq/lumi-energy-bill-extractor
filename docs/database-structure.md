# Database Structure

### Purpose

This document defines the relational structure required to support:

- PDF upload processing.
- LLM extraction and retry history.
- Derived calculations.
- Filtered listing and dashboard aggregation.
- Processing observability.

This structure assumes PostgreSQL.

# Tables Overview

The system uses two core tables:

- `invoices`
- `llm_attempts`

This separation isolates invoice domain data from LLM processing attempt history.

# Table: `invoices`

Represents one processed invoice per uploaded PDF.

### Responsibilities

- Store upload metadata.
- Store extracted structured fields.
- Store derived metrics.
- Track processing status and last known error.
- Support filtering and dashboard aggregation.

### Columns

#### Identification and Idempotency

- `id` (UUID, Primary Key)
- `sha256` (TEXT, UNIQUE, NOT NULL)

`sha256` enforces idempotency for repeated uploads of the same file.

#### Upload Metadata

- `original_filename` (TEXT, NOT NULL)
- `file_size_bytes` (BIGINT, NOT NULL)
- `mime_type` (TEXT)
- `storage_key` (TEXT)

#### Extracted Data

- `numero_cliente` (TEXT)
- `mes_referencia` (TEXT)
- `mes_referencia_date` (DATE)
- `extracted_json` (JSONB)

`mes_referencia_date` stores normalized month boundaries for range filters and groupings.

#### Derived Values

- `consumo_energia_kwh` (NUMERIC(14,3))
- `energia_compensada_kwh` (NUMERIC(14,3))
- `valor_total_sem_gd_rs` (NUMERIC(14,2))
- `economia_gd_rs` (NUMERIC(14,2))

#### Processing Status

- `status` (TEXT, NOT NULL)
- `last_error_code` (TEXT)
- `last_error_message` (TEXT)

Recommended status values:

- `PENDING`
- `SUCCESS`
- `FAILURE`

#### Timestamps

- `created_at` (TIMESTAMPTZ, NOT NULL)
- `updated_at` (TIMESTAMPTZ, NOT NULL)

# Table: `llm_attempts`

Represents each LLM processing attempt for a single invoice.

### Responsibilities

- Track retries and attempt order.
- Store provider and model metadata.
- Store observability and token usage data.
- Record success/failure outcome per attempt.

### Columns

- `id` (UUID, Primary Key)
- `invoice_id` (UUID, Foreign Key -> `invoices.id`, ON DELETE CASCADE)
- `attempt_number` (INT, NOT NULL)
- `provider` (TEXT, NOT NULL)
- `model` (TEXT, NOT NULL)
- `request_id` (TEXT)
- `duration_ms` (INT)
- `tokens_input` (INT)
- `tokens_output` (INT)
- `status` (TEXT, NOT NULL)
- `error_code` (TEXT)
- `error_message` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL)

Recommended status values:

- `SUCCESS`
- `FAILURE`

### Constraints

- UNIQUE (`invoice_id`, `attempt_number`)

This prevents duplicate attempt numbers for the same invoice.

# Indexing Strategy

Required indexes:

- UNIQUE index on `invoices.sha256`
- Index on `invoices.numero_cliente`
- Index on `invoices.mes_referencia_date`
- Composite index on (`numero_cliente`, `mes_referencia_date`)
- Index on `invoices.created_at`

These indexes support efficient filtering, aggregation, and pagination.

# Dashboard Aggregation Strategy

Energy dashboard queries must:

- Filter `status = SUCCESS`.
- Optionally filter by `numero_cliente`.
- Filter by `mes_referencia_date` range.
- Group by `mes_referencia_date`.
- Sum `consumo_energia_kwh` and `energia_compensada_kwh`.

Financial dashboard queries must:

- Use the same filtering strategy.
- Group by `mes_referencia_date`.
- Sum `valor_total_sem_gd_rs` and `economia_gd_rs`.

All dashboard aggregation must happen at the database level.
