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
- LLM extraction with retry + attempt history
- Domain validation + normalization
- Derived metrics computation
- Cursor pagination for list/dashboard endpoints

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+
- PostgreSQL 16+ (or Docker Compose from repository root)

### Install

From repository root:

```bash
pnpm install
```

## Environment Variables

### Local runtime

Copy template:

```bash
cp apps/api/.env.example apps/api/.env
```

Required values in `apps/api/.env`:

- `DATABASE_URL`
- `OPENAI_API_KEY`

Common optional values:

- `RETRY_LLM_IF_ERROR`
- `RETRY_LLM_MAX_CHANCES`
- `MAX_UPLOAD_MB`
- `UPLOAD_DIR`

### Test runtime

Test env lives in `apps/api/.env.test` and is loaded by Jest setup file `apps/api/test/load-test-env.ts`.

## Database and Migrations

From repository root:

```bash
pnpm api prisma:generate
pnpm api prisma:validate
pnpm api prisma:migrate:dev
```

For CI/deploy migration apply:

```bash
pnpm api prisma:migrate:deploy
```

## Run the API

Local watch mode:

```bash
pnpm api start:dev
```

Via Docker (from root):

```bash
pnpm docker:dev:up
```

## Running Tests and Quality Gates

From repository root:

```bash
pnpm api test
pnpm api test:e2e
pnpm api test:e2e:db
pnpm api typecheck
pnpm api typecheck:ci
pnpm api biome:check
```

## LLM Routing and Model Policy

- Credentials are env-based (`OPENAI_API_KEY`).
- Provider routing is code-based (not env-based):
  - `BILLS_LLM_EXTRACTOR` binding: `src/modules/bills/infrastructure/llm/bills-llm-extractor.module.ts`
  - current binding: `BillsOpenAiLlmExtractorAdapter`
- Model policy is code-based:
  - OpenAI model constant: `src/modules/bills/infrastructure/llm/openai/bills-openai-llm-extractor.adapter.ts` (`OPENAI_MODEL`)

To change provider/model strategy, update module/adapters in code.

## Operational Notes

- Never commit real credentials in `.env`.
- API uploads are stored under `UPLOAD_DIR` (default `uploads`).
- Create upload folder locally if needed:

```bash
mkdir -p apps/api/uploads
```

- If `dist/` is root-owned from previous container runs:

```bash
sudo chown -R "$(id -u):$(id -g)" apps/api/dist
```
