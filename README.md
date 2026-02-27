# Lumi Energy Bill Extractor

Backend service to ingest electricity bill PDFs, extract structured data with LLM, persist results, and expose listing/dashboard APIs.

## Table of Contents

- [About the Project](#about-the-project)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Getting Started](#getting-started)
- [Workspace Commands](#workspace-commands)
- [Documentation](#documentation)
- [Environment Variables](#environment-variables)

## About the Project

This repository contains the Lumi backend monorepo with the API application in `apps/api`.

Main API capabilities:
- upload PDF bills
- extract/normalize bill fields
- compute derived metrics
- store bill and LLM attempt history
- expose paginated bills and dashboard endpoints

## Tech Stack

- TypeScript
- NestJS (Fastify)
- Prisma
- PostgreSQL
- Jest
- Docker Compose
- pnpm workspaces

## Features

- SHA-256 idempotent upload flow (`POST /api/bills`)
- LLM extraction pipeline with attempt history and retries
- Cursor pagination for bill listing
- Monthly energy and finance dashboards
- Local development with Docker services

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+
- Docker (optional, for local infra)

### Installation

```bash
pnpm install
```

### Run Locally

Start infra:

```bash
pnpm docker:dev:up
```

Start API in watch mode:

```bash
pnpm api start:dev
```

## Workspace Commands

All commands below are executed from repository root.

```bash
pnpm test
pnpm test:e2e
pnpm test:e2e:db
pnpm api start:dev
pnpm api prisma:generate
pnpm api prisma:validate
pnpm api prisma:migrate:dev
pnpm api prisma:migrate:deploy
pnpm api biome:check
pnpm api biome:fix
pnpm api typecheck
pnpm api test
pnpm api test:e2e
pnpm api test:e2e:db
```

DB-backed e2e notes:
- ensure PostgreSQL is running (for example: `pnpm docker:dev:up`)
- `pnpm test:e2e:db` runs migrations with `apps/api/.env.test` before running DB e2e tests
- test runtime blocks external network access; LLM behavior must be mocked in tests

## Documentation

API runbook and operational instructions:
- [apps/api/README.md](/home/henrqq/Code/lumi-energy-bill-extractor/apps/api/README.md)

Product and architecture docs:
- [docs/requirements.md](/home/henrqq/Code/lumi-energy-bill-extractor/docs/requirements.md)
- [docs/tech-architecture.md](/home/henrqq/Code/lumi-energy-bill-extractor/docs/tech-architecture.md)
- [docs/tech-stack.md](/home/henrqq/Code/lumi-energy-bill-extractor/docs/tech-stack.md)
- [docs/database-structure.md](/home/henrqq/Code/lumi-energy-bill-extractor/docs/database-structure.md)

Implementation contract and plan:
- [CODEBASE.md](/home/henrqq/Code/lumi-energy-bill-extractor/CODEBASE.md)
- [CODEX.md](/home/henrqq/Code/lumi-energy-bill-extractor/CODEX.md)

## Environment Variables

API env files:
- `apps/api/.env.example`: base template
- `apps/api/.env`: local runtime values
- `apps/api/.env.test`: test-only defaults

See full variable details in:
- [apps/api/README.md](/home/henrqq/Code/lumi-energy-bill-extractor/apps/api/README.md)
