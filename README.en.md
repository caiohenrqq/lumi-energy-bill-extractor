<!-- Improved compatibility of back to top link: See: https://github.com/othneildrew/Best-README-Template/pull/73 -->
<a id="readme-top"></a>

# Lumi Energy Bill Extractor

![Recording 2026-02-28 at 17 20 37](https://github.com/user-attachments/assets/db9ab136-e181-4dc5-acde-a07a45e61e2f)

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#technical-decisions">Technical Decisions</a></li>
      </ul>
    </li>
    <li><a href="#live-website">Live Website</a></li>
    <li><a href="#api-docs-swagger">API Docs (Swagger)</a></li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
        <li><a href="#environment-keys-required">Environment Keys Required</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#license">License</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
## About The Project

[![Project Preview][project-screenshot]](#)

<!-- TODO: replace the image path above with the real product screenshot when available. -->

This repository is the root overview for the Lumi Energy Bill Extractor monorepo.

At a high level, the project:
- receives electricity bill PDFs
- extracts structured fields using LLM
- persists bill and attempt data
- exposes APIs for listing and dashboards

Detailed API behavior, endpoints, and operational specifics are documented in:
- [apps/api/README.md](./apps/api/README.md)
- [apps/web/README.md](./apps/web/README.md)
- [docs/](./docs)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Technical Decisions

#### 1. Technologies (what we use today)

- **Back-end**: Node.js + NestJS (Fastify) + TypeScript.
  - **Fastify**: lighter and faster than the default Express setup, helping the API core scale better.
  - **NestJS**: more opinionated and modular foundation (DI, modules, layers), reducing rework and improving long-term maintainability; preferred over a direct Express baseline for this architectural foundation.
- **Data layer**: PostgreSQL + Prisma ORM.
- **LLM**: OpenAI Responses API with strict `json_schema` output.
- **Observability**: `nestjs-pino` (Pino) for structured logs, plus `pino-pretty` in development for easier local debugging.
- **Code quality**: Biome for lint + formatting in a single tool, reducing style drift and speeding up local/CI checks.
- **API documentation**: Swagger / OpenAPI.
- **Front-end**: React + Vite + Tailwind CSS.
- **Testing**: Jest (unit, integration, and e2e).
- **Monorepo + Dev experience**: pnpm workspaces + Docker Compose for local stack. The monorepo setup better simulates a real end-to-end scenario (API + Web + database + contracts), reduces environment drift *~~the classic "works on my machine"~~*, and speeds up integrated validation.

#### 2. Architecture Pattern (how it is structured)

- **Domain-driven modular architecture (clear responsibilities)**:
  - Organized into `presentation`, `application`, `domain`, and `infrastructure`.
  - Keeps HTTP delivery, use-case orchestration, business rules, and external integrations separated.
- **Isolated domain layer (protected business logic)**:
  - Core validation, normalization, and derived metrics stay in domain code.
  - Framework/provider/database changes do not require rewriting core rules.
- **Ports & Adapters (pluggable integrations)**:
  - Application services depend on contracts (ports), not concrete implementations.
  - Adapters are injected via DI, improving testability and reducing change impact.
- **Stable API contracts (DTO-first)**:
  - Controllers expose explicit input/output DTOs to reduce front-end/back-end ambiguity.
  - Breaking contract changes should be planned to preserve client compatibility.
- **Anti-corruption boundary for LLM**:
  - External provider payloads never enter domain logic without validation/normalization.
  - LLM output is treated as untrusted until it passes schema + domain rules.
- **Practical extensibility (storage example)**:
  - Application code depends on storage ports only; concrete providers stay in infrastructure.
  - Local implementation and cloud references (including `AWS S3`) already exist.
  - Adding a new provider requires:
    - implementing the same port (for example, `BillsStoragePort`);
    - registering the provider in the infrastructure module;
    - selecting the active adapter through config/env.
- **Sustainable codebase for team + AI agents**:
  - Predictable structure improves maintenance, onboarding, and technical reviews.
  - Speeds up feature evolution with lower regression risk.

<img width="3468" height="904" alt="mermaid-diagram(1)" src="https://github.com/user-attachments/assets/a401f2a5-bcba-449b-83cd-aa158c33b4b3" />

#### 3. Defined Rules (what and why we enforce)

- **Upload idempotency (cost + consistency)**:
  - PDFs are identified by `sha256` to prevent duplicate processing.
  - Since each LLM call consumes tokens, this reduces cost and avoids duplicated records.
- **Explicit reprocessing with confirmation (cost safety)**:
  - `POST /api/bills/:id/retry` is available for legitimate re-extraction cases.
  - It requires `confirm: true` to prevent accidental retries and unnecessary token spend.
- **Retry policy with configurable limit**:
  - Retry count is controlled via `RETRY_LLM_MAX_CHANCES`.
  - Prevents silent loops and keeps operational behavior predictable.
- **Production abuse protection (token/cost safety)**:
  - In `production`, the API applies IP-based rate limiting and robot/crawler user-agent blocking.
  - High-cost routes (`POST /api/bills` and `POST /api/bills/:id/retry`) use a stricter limit bucket.
  - Goal: reduce automated abuse and protect LLM token usage.
- **Strict LLM response validation (data reliability)**:
  - Output is accepted only if it passes schema + domain constraints.
  - Protects dashboards and analytics from malformed or hallucinated data.
- **Prompt-injection mitigation (AI safety)**:
  - Defensive prompting, metadata sanitization, and suspicious-pattern logging (`llm.injection.suspected`).
  - Reduces extraction manipulation risk and improves auditability.
- **Standardized error model (stable API contract)**:
  - Errors are normalized to domain codes (`VALIDATION_ERROR`, `LLM_INVALID_RESPONSE`, etc.).
  - Makes API consumption more predictable for front-end and integrations.
- **Structured request-level logging (production operations)**:
  - Logs include `requestId`, named events, and sanitized fields.
  - Speeds up troubleshooting and end-to-end correlation.
- **Layered testing strategy**:
  - Domain: pure unit tests for rules and calculations.
  - Application: unit tests with port mocks (repository, LLM, storage).
  - API: e2e + DB integration tests for HTTP contracts, flow, and persistence.
  - External LLM integrations stay mocked in automation for speed and predictability.

#### 4. Production Operation (how deployment works)

- **Difference between `docker-compose.dev` and `docker-compose.prod`**:
  - `dev`: optimized for iteration speed (hot reload, code mounts, `prisma:migrate:dev`, local DB, debugging convenience).
  - `prod`: optimized for security/stability (`read_only`, `tmpfs`, `cap_drop`, `no-new-privileges`, healthchecks, log rotation, required env vars).
- **Why both infrastructure files exist**:
  - Development and production have different goals, so one setup should not force the other.
  - This separation avoids deploy improvisation and makes local convenience vs. operational requirements explicit.
- **Production services (low-cost/free stack)**:
  - **Supabase**
  - **Vercel**
  - **Render**
- **Selection rationale**:
  - The primary reason is cost: the system was designed to run with low resource usage and remain stable on these platforms.

#### 5. Production Protection (what to configure)

Set these values in your production environment (`apps/api/.env` or platform env panel):

```bash
NODE_ENV=production
BLOCK_BOT_USER_AGENTS=true
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=120
RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS=8
```

Recommended checklist:
- Set `CORS_ORIGINS` to explicit domains (avoid `*` in production).
- Ensure your proxy/CDN forwards `x-forwarded-for` correctly for IP-based limiting.
- Monitor `429 RATE_LIMITED` responses and tune thresholds based on real traffic.
- If legitimate crawlers must access the app, review `BLOCK_BOT_USER_AGENTS`.

## Live Website

- Front-end (Vercel): `https://lumi-energy-bill-extractor-api.vercel.app/`
- API base URL (Render): `https://lumi-energy-bill-extractor.onrender.com/api`
- Note: on free-tier hosting, the first request may take ~30-60s while the API wakes up (cold start).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API Docs (Swagger)

- Development: `http://localhost:3000/docs`
- Production: `https://lumi-energy-bill-extractor-api.vercel.app/docs`

Swagger is enabled only outside production in current code. If production docs are exposed later, use the production URL above.
Why Swagger:
- speeds up front-end/back-end integration and manual endpoint validation
- provides a living API contract (routes, payloads, and response codes)
- reduces API misuse during development and QA

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- GETTING STARTED -->
## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+
- Docker + Docker Compose (for local API + database runtime)

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/henrqq/lumi-energy-bill-extractor.git
   cd lumi-energy-bill-extractor
   ```
2. Install dependencies
   ```sh
   pnpm install
   ```
3. Prepare env files
   ```sh
   cp apps/api/.env.example apps/api/.env
   cp apps/api/.env.example apps/api/.env.test
   ```
4. Start local infrastructure
   ```sh
   pnpm docker:dev:up
   ```
   This starts both `database` and `api` containers in development mode.

### Environment Keys Required

Set these keys in `apps/api/.env`.

| Key | Required | Purpose | If left default / unchanged |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma. | No safe default for real usage. App fails to start or fails DB operations if invalid/missing. |
| `DIRECT_URL` | No | Direct connection used by Prisma migrations/CLI. | If missing, Prisma CLI falls back to `DATABASE_URL`. |
| `OPENAI_API_KEY` | Yes | Auth key for bill extraction with the OpenAI provider. | No safe default. Extraction requests fail without a valid key. |
| `NODE_ENV` | No | Runtime mode (`development`, `test`, `production`). | Defaults to `development`; enables dev-oriented behavior. |
| `PORT` | No | API listen port. | Defaults to `3000`. |
| `APP_VERSION` | No | Version emitted in structured logs for traceability. | Defaults to `dev`. |
| `CORS_ORIGINS` | No | Allowed CORS origins (comma-separated). | Defaults to `*`. |
| `MAX_UPLOAD_MB` | No | Maximum accepted upload size in MB. | Defaults to `10`; larger files are rejected with 413. |
| `UPLOAD_DIR` | No | Local disk path used by local storage adapter. | Defaults to `uploads`. |
| `RETRY_LLM_IF_ERROR` | No | Enables retry attempts when LLM extraction fails. | Defaults to `true`. |
| `RETRY_LLM_MAX_CHANCES` | No | Maximum number of LLM attempts when retry is enabled. | Defaults to `2`. |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | No | Sampling rate for successful HTTP request logs (`0..1`). | Defaults to `1` (log all successful requests). |
| `RATE_LIMIT_WINDOW_MS` | No | Rate-limit window duration in ms (production). | Defaults to `60000` (60s). |
| `RATE_LIMIT_MAX_REQUESTS` | No | Max requests per IP in the window (general bucket). | Defaults to `120`. |
| `RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS` | No | Max requests per IP for `POST /api/bills` and `/retry` in the window. | Defaults to `8`. |
| `BLOCK_BOT_USER_AGENTS` | No | Blocks known robot/crawler user-agents in production. | Defaults to `true`. |

For full API-level env reference:
- [apps/api/README.md](./apps/api/README.md)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- USAGE -->
## Usage

From repository root:

1. Start dev stack (API + database via Docker)
   ```sh
   pnpm docker:dev:up
   ```
2. Run tests and checks
   ```sh
   pnpm test
   pnpm test:e2e
   pnpm test:e2e:db
   ```

Useful shortcuts:

```sh
pnpm api start:dev        # run API only
pnpm api prisma:studio    # open Prisma Studio
pnpm web dev              # run front-end only
pnpm biome:fix:all        # fix lint/format for api + web
pnpm docker:dev:logs      # tail local stack logs
```
<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->
## License

Distributed under the ISC license. See `package.json` for details.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

[project-screenshot]: images/project-preview.png
