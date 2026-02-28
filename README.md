<!-- Improved compatibility of back to top link: See: https://github.com/othneildrew/Best-README-Template/pull/73 -->
<a id="readme-top"></a>

<!-- PROJECT SHIELDS -->
[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]
[![License][license-shield]][license-url]

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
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
- [apps/api/README.md](/home/henrqq/Code/lumi-energy-bill-extractor/apps/api/README.md)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

- TypeScript
- NestJS (Fastify)
- Prisma
- PostgreSQL
- Docker Compose
- pnpm workspaces

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Technical Decisions

- **Node.js + NestJS (Fastify adapter)**: chosen for a typed, modular backend with strong DI/testing patterns and good performance for I/O-heavy PDF + LLM workflows.
- **Prisma ORM**: chosen for type-safe DB access, schema-driven migrations, and predictable repository code in a TypeScript codebase.
- **PostgreSQL**: chosen for relational consistency, mature indexing/querying, and stable production behavior for bill/attempt history data.
- **OpenAI (Responses API)**: chosen as the first LLM provider due to high JSON extraction reliability with schema-constrained outputs.
- **Docker Compose (dev)**: chosen to standardize local runtime (API + DB) and reduce environment drift across machines.

## Live Website

- `TBD` (add production/staging URL here when available)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API Docs (Swagger)

- Development: `http://localhost:3000/docs`
- Production: `https://<prod-api-domain>/docs` (placeholder for future deployment)

Swagger is enabled only outside production in current code. If production docs are exposed later, use the production URL above.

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
| `OPENAI_API_KEY` | Yes | Auth key for bill extraction with the OpenAI provider. | No safe default. Extraction requests fail without a valid key. |
| `NODE_ENV` | No | Runtime mode (`development`, `test`, `production`). | Defaults to `development`; enables dev-oriented behavior. |
| `PORT` | No | API listen port. | Defaults to `3000`. |
| `APP_VERSION` | No | Version emitted in structured logs for traceability. | Defaults to `dev`. |
| `MAX_UPLOAD_MB` | No | Maximum accepted upload size in MB. | Defaults to `10`; larger files are rejected with 413. |
| `UPLOAD_DIR` | No | Local disk path used by local storage adapter. | Defaults to `uploads`. |
| `RETRY_LLM_IF_ERROR` | No | Enables retry attempts when LLM extraction fails. | Defaults to `true`. |
| `RETRY_LLM_MAX_CHANCES` | No | Maximum number of LLM attempts when retry is enabled. | Defaults to `2`. |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | No | Sampling rate for successful HTTP request logs (`0..1`). | Defaults to `1` (log all successful requests). |

For full API-level env reference:
- [apps/api/README.md](/home/henrqq/Code/lumi-energy-bill-extractor/apps/api/README.md)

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
<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->
## License

Distributed under the ISC license. See `package.json` for details.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[contributors-shield]: https://img.shields.io/github/contributors/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[contributors-url]: https://github.com/henrqq/lumi-energy-bill-extractor/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[forks-url]: https://github.com/henrqq/lumi-energy-bill-extractor/network/members
[stars-shield]: https://img.shields.io/github/stars/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[stars-url]: https://github.com/henrqq/lumi-energy-bill-extractor/stargazers
[issues-shield]: https://img.shields.io/github/issues/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[issues-url]: https://github.com/henrqq/lumi-energy-bill-extractor/issues
[license-shield]: https://img.shields.io/github/license/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[license-url]: https://github.com/henrqq/lumi-energy-bill-extractor/blob/main/LICENSE
[project-screenshot]: images/project-preview.png
