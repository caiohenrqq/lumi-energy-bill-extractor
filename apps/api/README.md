<a id="readme-top"></a>

# Lumi Energy Bill Extractor API

Technical README for the API app in `apps/api`.

Root overview (monorepo-level) is documented in:
- [../../README.md](../../README.md)
- [../../README.en.md](../../README.en.md)

## Table of Contents

- [Service Scope](#service-scope)
- [Runtime and Access](#runtime-and-access)
- [API Docs (Swagger)](#api-docs-swagger)
- [Environment Variables](#environment-variables)
- [Database and Migrations](#database-and-migrations)
- [Endpoints](#endpoints)
- [Request Examples](#request-examples)
- [Logging and Observability](#logging-and-observability)
- [Error Model](#error-model)
- [Local Commands](#local-commands)
- [Testing and Quality Gates](#testing-and-quality-gates)

## Service Scope

This API is responsible for:
- receiving electricity bill PDFs
- extracting normalized data with LLM
- computing derived business metrics
- persisting bill and LLM-attempt history
- exposing paginated list and dashboard endpoints

The API global prefix is `/api`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Runtime and Access

- Default local port: `3000`
- Base URL (local): `http://localhost:3000`
- API base path: `http://localhost:3000/api`
- Swagger docs (non-production only): `http://localhost:3000/docs`

Run modes:
- Full dev stack (API + DB containers) from repo root: `pnpm docker:dev:up`
- API process only from `apps/api`: `pnpm start:dev`

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API Docs (Swagger)

- Development: `http://localhost:3000/docs`
- Production endpoints docs: `https://lumi-energy-bill-extractor-api.vercel.app/docs`

Current behavior:
- Swagger is enabled when `NODE_ENV` is not `production`.
- In `production`, docs are currently disabled by default.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Environment Variables

Source of truth: [`src/core/config/env/env.schema.ts`](src/core/config/env/env.schema.ts).

| Key | Required | Default | Purpose | Behavior if not changed |
| --- | --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `test`, `production`). | Runs in development mode by default. |
| `APP_VERSION` | No | `dev` | Version field injected into logs. | Logs emit `version: "dev"`. |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | No | `1` | Sampling rate (`0..1`) for successful HTTP request logs. | All successful requests are logged. |
| `CORS_ORIGINS` | No | `*` | Allowed CORS origins (comma-separated). | API accepts requests from any origin. |
| `PORT` | No | `3000` | API listen port. | API listens on `3000`. |
| `MAX_UPLOAD_MB` | No | `10` | Multipart file size limit for uploads. | Uploads above 10MB return `413 FILE_TOO_LARGE`. |
| `UPLOAD_DIR` | No | `uploads` | Local storage path for local disk adapter. | Files are saved under `uploads`. |
| `DATABASE_URL` | Yes | none | Prisma/PostgreSQL connection string. | App cannot perform DB operations without a valid value. |
| `DIRECT_URL` | No | none | Direct DB connection for Prisma migrations/CLI. | If missing, Prisma CLI falls back to `DATABASE_URL`. |
| `RETRY_LLM_IF_ERROR` | No | `true` | Enables retry loop after LLM extraction failure. | Retry loop is enabled. |
| `RETRY_LLM_MAX_CHANCES` | No | `2` | Max extraction attempts when retry is enabled. | Up to 2 attempts are executed. |
| `RATE_LIMIT_WINDOW_MS` | No | `60000` | Rate-limit window duration in milliseconds (production only). | Uses 60-second windows. |
| `RATE_LIMIT_MAX_REQUESTS` | No | `120` | Max requests per IP in each window (general bucket). | IPs are limited to 120 requests/60s. |
| `RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS` | No | `8` | Max requests per IP for `POST /api/bills` and `/retry` in each window. | Upload/retry routes are more restrictive. |
| `BLOCK_BOT_USER_AGENTS` | No | `true` | Blocks likely robot/crawler user-agents in production. | Robot-like user-agents are denied. |
| `OPENAI_API_KEY` | Yes | none | API key for OpenAI extraction adapter. | Extraction fails if missing/invalid. |

Notes:
- Use `.env` for local runtime.
- Use `.env.test` for DB-backed tests (`test:e2e:db`).
- Abuse protection middleware is enabled only when `NODE_ENV=production`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Database and Migrations

From `apps/api`:

```bash
pnpm prisma:generate
pnpm prisma:validate
pnpm prisma:migrate:dev
```

For CI/deploy:

```bash
pnpm prisma:migrate:deploy
```

Local Docker stack currently starts API with `prisma:migrate:dev` before `start:dev`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Endpoints

### System

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Basic health status (`{ "status": "ok" }`). |
| `GET` | `/api/health/llm` | LLM provider health check. |

### Bills

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/bills` | Upload PDF (`multipart/form-data`, field name must be `file`). |
| `GET` | `/api/bills` | Cursor-paginated bill listing with optional filters. |
| `GET` | `/api/bills/:id/attempts` | List LLM attempts for a bill. |
| `POST` | `/api/bills/:id/retry` | Force retry by bill id. Requires body `{ "confirm": true }`. |

`GET /api/bills` query params:
- `customerNumber`
- `from` (YYYY-MM)
- `to` (YYYY-MM)
- `referenceMonth` (MMM/YYYY)
- `limit`
- `cursor`

Behavioral notes:
- Upload is idempotent by file SHA-256.
- Duplicate + `SUCCESS` returns existing bill.
- Duplicate + `FAILURE` triggers retry path.
- Duplicate + `PENDING` returns validation error.
- `GET /api/bills` with no query params and empty data returns `400 VALIDATION_ERROR` with upload guidance.

### Dashboards

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/dashboards/energy` | Monthly energy aggregates. |
| `GET` | `/api/dashboards/finance` | Monthly finance aggregates. |

Dashboard query params:
- `customerNumber`
- `from` (YYYY-MM)
- `to` (YYYY-MM)
- `referenceMonth` (MMM/YYYY)
- `groupBy`
- `limit`
- `cursor`

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Request Examples

```bash
# Health
curl -s http://localhost:3000/api/health
```

```bash
# Upload bill PDF
curl -X POST http://localhost:3000/api/bills \
  -F "file=@./FATURAS/sample-bill.pdf"
```

```bash
# List bills with filters
curl -s "http://localhost:3000/api/bills?customerNumber=7202210726&from=2024-01&to=2024-12&limit=20"
```

```bash
# Energy dashboard
curl -s "http://localhost:3000/api/dashboards/energy?customerNumber=7202210726&from=2024-01&to=2024-12&groupBy=month"
```

```bash
# Finance dashboard
curl -s "http://localhost:3000/api/dashboards/finance?customerNumber=7202210726&from=2024-01&to=2024-12&groupBy=month"
```

```bash
# Explicit retry (cost-aware)
curl -X POST http://localhost:3000/api/bills/<bill-id>/retry \
  -H "Content-Type: application/json" \
  -d '{"confirm": true}'
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Logging and Observability

### Log Format

- Structured logs with `pino`.
- Production: JSON lines (one event per line).
- Development/test: `pino-pretty` single-line output for readability.

### Core request fields

HTTP request logs include:
- `event`
- `requestId`
- `method`
- `route`
- `statusCode`
- `durationMs`
- `userId`
- `accountId`
- `ip`
- `userAgent`
- plus logger base fields: `service`, `env`, `version`, `time`, `level`

### Event catalog

Request-level:
- `http.request`
- `http.request.fail`

Bills domain:
- `bill.upload.start`
- `bill.upload.persisted`
- `bill.uploaded`
- `bill.upload.fail`
- `bill.duplicate_ignored`
- `bill.processing.started`
- `bill.processing.completed`
- `bill.processing.failed`
- `bill.retry_requested`
- `bill.retry.fail`
- `bills.list.start`
- `bills.list.success`
- `bills.attempts.success`
- `bills.attempts.fail`
- `bills.dashboard.energy.start`
- `bills.dashboard.energy.success`
- `bills.dashboard.finance.start`
- `bills.dashboard.finance.success`

LLM/metrics:
- `llm.attempt.started`
- `llm.attempt.completed`
- `llm.attempt.fail`
- `llm.injection.suspected`
- `metrics.derived`

### Failure shape

For failures, logs normalize to:
- `error.type`
- `error.message`
- `error.code` (domain-level when available)
- `error.stack` (5xx/error logs)
- optional DB metadata:
  - `db.code` (Prisma error code, e.g. `P2021`)
  - `db.pgCode` (Postgres code, e.g. `42P01`)
  - `db.table`

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Error Model

Common domain error codes:
- `INVALID_FILE_TYPE`
- `EMPTY_FILE`
- `FILE_TOO_LARGE`
- `LLM_INVALID_RESPONSE`
- `LLM_PROVIDER_ERROR`
- `VALIDATION_ERROR`

HTTP exception handling:
- Domain and validation errors return structured `{ code, message }` payloads.
- Unknown errors return `500` with `INTERNAL_SERVER_ERROR` response body.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Local Commands

Run from `apps/api` unless stated otherwise.

```bash
pnpm start:dev            # run API in watch mode for local development
pnpm build                # compile TypeScript to dist/
pnpm start:prod           # run compiled app from dist/src/main.js
pnpm prisma:generate      # regenerate Prisma client from schema
pnpm prisma:validate      # validate prisma schema syntax/config
pnpm prisma:migrate:dev   # create/apply dev migrations to local DB
pnpm prisma:migrate:deploy # apply existing migrations (CI/prod style)
pnpm prisma:studio        # open Prisma Studio DB browser
pnpm biome:check          # run lint/format checks without writing fixes
pnpm biome:fix            # auto-fix lint/format issues where possible
pnpm typecheck            # TypeScript check (no emit)
pnpm typecheck:ci         # CI-safe TypeScript check (no incremental cache)
pnpm test                 # run unit test suite
pnpm test:e2e             # run HTTP e2e tests (mocked DB/services where configured)
pnpm test:e2e:db          # run DB-backed e2e tests with test migrations
```

From repo root:

```bash
pnpm docker:dev:up        # start local docker stack (api + database)
pnpm docker:dev:down      # stop and remove local docker stack
pnpm docker:dev:build     # rebuild docker images for local stack
pnpm docker:dev:logs      # tail docker logs for local stack services
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Testing and Quality Gates

Recommended sequence:
1. ensure database is available (local Docker stack is easiest)
2. `pnpm test`
3. `pnpm test:e2e`
4. `pnpm test:e2e:db`
5. `pnpm typecheck`
6. `pnpm biome:check`

Testing constraints:
- test runtime blocks external network calls (only localhost)
- LLM calls should be mocked/faked in tests

<p align="right">(<a href="#readme-top">back to top</a>)</p>
