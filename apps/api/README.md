# Lumi Energy Extractor API

NestJS API for ingesting energy bill PDFs, extracting normalized data with LLM, persisting bills/attempts, and serving listing/dashboard endpoints.

## Table of Contents

- [About the Project](#about-the-project)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database and Migrations](#database-and-migrations)
- [Run the API](#run-the-api)
- [Running Tests and Quality Gates](#running-tests-and-quality-gates)
- [LLM Routing and Model Policy](#llm-routing-and-model-policy)
- [Operational Notes](#operational-notes)

## About the Project

This app exposes:

- `POST /api/bills` for PDF upload and processing
- `POST /api/bills/:id/retry` for explicit force retry by bill id
- `GET /api/bills` for paginated bill listing
- `GET /api/dashboards/energy` for monthly energy aggregation
- `GET /api/dashboards/finance` for monthly finance aggregation

## Tech Stack

- TypeScript
- NestJS (Fastify)
- Prisma
- PostgreSQL
- Jest
- pnpm

## Features

- SHA-256 idempotent upload flow
- Retry behavior:
  - duplicate hash + `SUCCESS` remains idempotent (`duplicated: true`)
  - duplicate hash + `FAILURE` retries processing (`duplicated: false`)
  - retry is rejected for `PENDING` bills
- LLM extraction with retry + attempt history
- Domain validation + normalization
- Derived metrics computation
- Cursor pagination for list/dashboard endpoints

LLM attempt numbering is monotonic per bill:
- if first run records attempt `1`, a retry continues at `2` (then `3`, etc.)

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+
- PostgreSQL 16+ (or Docker Compose managed from repository root)

Command scope for this file:
- run commands from `apps/api` unless explicitly stated otherwise

## Environment Variables

### Local runtime

Copy template:

```bash
cp .env.example .env
```

Required values in `.env`:

- `DATABASE_URL`
- `OPENAI_API_KEY`

Common optional values:

- `RETRY_LLM_IF_ERROR`
- `RETRY_LLM_MAX_CHANCES`
- `MAX_UPLOAD_MB`
- `UPLOAD_DIR`

### Test runtime

Test env lives in `.env.test` and is loaded by `test/load-test-env.ts`.
Use a dedicated test database in `DATABASE_URL` (default: `lumi_energy_test`).

## Database and Migrations

```bash
pnpm prisma:generate
pnpm prisma:validate
pnpm prisma:migrate:dev
```

For CI/deploy migration apply:

```bash
pnpm prisma:migrate:deploy
```

## Run the API

Local watch mode:

```bash
pnpm start:dev
```

Via Docker:

```bash
cd ../..
pnpm docker:dev:up
```

## Running Tests and Quality Gates

```bash
pnpm test
pnpm test:e2e
pnpm test:e2e:db
pnpm typecheck
pnpm typecheck:ci
pnpm biome:check
```

Recommended local validation order:
1. start PostgreSQL (for example, from repository root: `pnpm docker:dev:up`)
2. run `pnpm test`
3. run `pnpm test:e2e`
4. run `pnpm test:e2e:db` (automatically runs `prisma migrate deploy` with `.env.test` before DB e2e)

Test safety:
- unit/e2e/e2e-db tests block external network calls (only localhost is allowed)
- all LLM behavior in tests must be mocked/faked

## LLM Routing and Model Policy

- Credentials are env-based (`OPENAI_API_KEY`).
- Provider routing is code-based (not env-based):
  - `BILLS_LLM_EXTRACTOR` binding: `src/modules/bills/infrastructure/llm/bills-llm-extractor.module.ts`
  - current binding: `BillsOpenAiLlmExtractorAdapter`
- Model policy is code-based:
  - OpenAI constants: `src/shared/constants/llm-models.ts` (`OPENAI_PROVIDER`, `OPENAI_MODEL`)
