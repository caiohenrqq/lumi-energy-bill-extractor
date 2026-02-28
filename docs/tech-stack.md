# Tech Stack

### Purpose

This document defines the selected technologies and why they are used.

# Architecture Pattern

### Clean Architecture (minimal)

- Features are organized with strict layers: `presentation`, `application`, `domain`, `infrastructure`.
- `domain` is framework-agnostic and contains only pure business rules/entities/errors.
- `application` exposes use-cases and repository ports.
- `infrastructure` implements ports (for example, Prisma repositories).

# Back-end Framework

### NestJS + Fastify

- `NestJS` is the main framework used to organize modules, dependency injection, and testable application layers.
- `Fastify` is the HTTP adapter used for better performance and lower overhead.

# Logging and Observability

### `nestjs-pino`

- `nestjs-pino` provides structured logging integrated with NestJS.
- It supports request-level context and efficient JSON logs.

# API Documentation

### Swagger / OpenAPI

- Swagger is used to expose and document the REST contract.
- It provides interactive endpoint documentation for integration and validation.

# Data Layer

### PostgreSQL

- PostgreSQL is the primary relational database.
- It supports indexes and aggregations required by invoice filtering and dashboards.

### Prisma

- Prisma is used for schema modeling, migrations, and type-safe database access.
- It maps core entities such as invoices and LLM attempts.

# Validation

### Zod

- Zod is used for runtime validation and parsing.
- It validates environment configuration and structured extraction payloads.

# External AI Provider

### OpenAI (initial provider)

- OpenAI is the initial multimodal provider for PDF extraction.
- The architecture remains provider-agnostic so providers/models can be replaced with minimal change.

# Tooling

### Docker

- Docker is used to standardize local infrastructure environments.
- It helps keep development and CI setup consistent.

### `pnpm`

- `pnpm` manages workspace dependencies and lockfile consistency.
- It provides fast and deterministic installs.

### Jest

- Jest is used for unit and integration/e2e tests.
- It validates core behaviors such as validation, calculations, retries, and endpoint behavior.
