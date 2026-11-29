<div align="center">

# Lumi Energy Bill Extractor

**Upload an electricity bill PDF and get structured, validated data and dashboards back, extracted by an LLM.**

A NestJS (Fastify) API and a React web app in one pnpm monorepo, backed by PostgreSQL.

[![demo](https://img.shields.io/website?url=https%3A%2F%2Flumi-energy-bill-extractor-api.vercel.app&label=demo)](https://lumi-energy-bill-extractor-api.vercel.app)
[![node](https://img.shields.io/badge/node-22%2B-5fa04e)](https://nodejs.org/)
[![nestjs](https://img.shields.io/badge/nestjs-fastify-e0234e)](https://nestjs.com/)
[![postgresql](https://img.shields.io/badge/postgresql-prisma-4169e1)](https://www.prisma.io/)
[![license](https://img.shields.io/github/license/caiohenrqq/lumi-energy-bill-extractor)](LICENSE)

<img src="https://github.com/user-attachments/assets/db9ab136-e181-4dc5-acde-a07a45e61e2f" alt="Uploading a bill PDF, then browsing the extracted bills and the energy and finance dashboards" width="900">

</div>

## Why

Electricity bills are PDFs, often scanned, with the numbers that matter spread across tables in no fixed layout. Scraping them breaks with every new layout.

This project sends the whole PDF to a multimodal LLM and asks for strict JSON. Then it treats that answer as untrusted input: it's validated against a schema and domain rules before anything is stored.

## Features

- **Multimodal extraction:** the full PDF goes to the OpenAI Responses API with a strict `json_schema`, so scanned bills work too.
- **Validated before stored:** the LLM's output must pass the schema and domain rules (reference month format, valid amounts). Invalid answers are stored as failed attempts with a clear error code.
- **Derived metrics:** consumption, compensated energy, total without distributed generation (GD) and GD savings are computed from the extracted fields, not asked of the model.
- **Cost-aware:** uploads are deduplicated by `sha256`, retries are capped by config, and re-extracting a bill needs an explicit `confirm: true`.
- **Production hardening:** per-IP rate limiting with a stricter bucket for the expensive routes, bot user-agent blocking, and prompt-injection signals logged as `llm.injection.suspected`.
- **Dashboards:** energy and finance endpoints feed the React app's charts.

## Requirements

- Node.js 22 or newer
- pnpm 10 or newer
- Docker and Docker Compose, for the local API and database
- An OpenAI API key

## Quick start

```sh
git clone https://github.com/caiohenrqq/lumi-energy-bill-extractor.git
cd lumi-energy-bill-extractor
pnpm install

cp apps/api/.env.example apps/api/.env        # set DATABASE_URL and OPENAI_API_KEY
cp apps/api/.env.example apps/api/.env.test

pnpm docker:dev:up                            # API + PostgreSQL, http://localhost:3000
pnpm start:dev:web                            # web app
```

Swagger is served at `http://localhost:3000/docs` outside production.

<details>
<summary>All environment variables</summary>

Set these in `apps/api/.env`. Only the first two have no usable default.

| Key | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string for Prisma | required |
| `OPENAI_API_KEY` | Key for the OpenAI provider | required |
| `DIRECT_URL` | Direct connection for Prisma migrations | `DATABASE_URL` |
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `PORT` | API port | `3000` |
| `APP_VERSION` | Version written to structured logs | `dev` |
| `CORS_ORIGINS` | Allowed origins, comma-separated | `*` |
| `MAX_UPLOAD_MB` | Largest accepted upload; bigger files get a 413 | `10` |
| `UPLOAD_DIR` | Folder for the local storage adapter | `uploads` |
| `RETRY_LLM_IF_ERROR` | Retry when extraction fails | `true` |
| `RETRY_LLM_MAX_CHANCES` | Most LLM attempts per bill | `2` |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | Share of successful requests logged (`0..1`) | `1` |
| `RATE_LIMIT_WINDOW_MS` | Rate-limit window in production | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Requests per IP per window | `120` |
| `RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS` | Same, for `POST /api/bills` and `/retry` | `8` |
| `BLOCK_BOT_USER_AGENTS` | Block crawler user-agents in production | `true` |

The full reference is in [apps/api/README.md](apps/api/README.md).
</details>

## Usage

| Endpoint | What it does |
|---|---|
| `POST /api/bills` | Uploads a PDF (`multipart/form-data`) and extracts it |
| `POST /api/bills/:id/retry` | Extracts a bill again; the body must be `{ "confirm": true }` |
| `GET /api/bills` | Lists bills by customer, reference month or date range, with cursor pagination |
| `GET /api/bills/:id/attempts` | Shows every extraction attempt for a bill |
| `GET /api/dashboards/energy` | Consumption and compensated energy over time |
| `GET /api/dashboards/finance` | Amounts and GD savings over time |
| `GET /api/health`, `GET /api/health/llm` | API and LLM provider health |

| Command | What it does |
|---|---|
| `pnpm docker:dev:up` / `down` / `logs` | Starts, stops or tails the local stack |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` / `pnpm test:e2e:db` | End-to-end tests, without and with a real database |
| `pnpm api prisma:studio` | Opens Prisma Studio |
| `pnpm biome:fix:all` | Lints and formats the API and the web app |

## How it works

```text
apps/
├── api/            NestJS (Fastify) API, Prisma schema and migrations
│   └── src/modules/bills/
│       ├── presentation/     controllers and DTOs
│       ├── application/      use cases, depending only on ports
│       ├── domain/           validation, normalization, derived metrics
│       └── infrastructure/   Prisma, OpenAI and storage adapters
└── web/            React + Vite + Tailwind CSS dashboard
docs/               requirements, architecture, database structure
infrastructure/     Docker Compose files for dev and prod
```

<img src="https://github.com/user-attachments/assets/a401f2a5-bcba-449b-83cd-aa158c33b4b3" alt="Architecture diagram: presentation, application, domain and infrastructure layers" width="900">

- **Ports and adapters:** use cases depend on ports such as `BillsStoragePort`, never on Prisma, OpenAI or the filesystem directly. Adding S3 storage means one new adapter and a config switch.
- **Anti-corruption boundary:** the LLM's answer is parsed and normalized before it reaches the domain. For example, the GD compensation line comes negative on bills and is stored as an absolute value.
- **Stable error contract:** failures map to domain codes such as `VALIDATION_ERROR` and `LLM_INVALID_RESPONSE`, so the web app can handle them predictably.
- **Testing by layer:** pure unit tests for the domain, mocked ports for use cases, and end-to-end tests against a real database for HTTP contracts. The LLM is always mocked in automated tests.
- **Two compose files:** `dev` favors iteration (hot reload, bind mounts); `prod` favors safety (`read_only`, `cap_drop`, `no-new-privileges`, healthchecks, log rotation).
- **Hosting:** web on Vercel, API on Render, database on Supabase, all on free tiers. The first request after idle can take 30 to 60 seconds while the API wakes up.

More detail lives in [`docs/`](docs).

## License

[MIT](LICENSE)
