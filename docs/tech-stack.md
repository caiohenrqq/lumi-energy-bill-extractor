# Tech Stack

### NestJS + Fastify
- `NestJS` is the main application framework, giving us modular architecture (controller/service/repository) and good testability.
- `Fastify` is the HTTP platform adapter for better performance and lower overhead.

### nestjs-pino
- `nestjs-pino` integrates the high-performance `pino` logger with NestJS.
- Provides structured, fast logging with support for request context and easy log enrichment.

### Swagger / OpenAPI
- Swagger (OpenAPI) is used to document and expose the REST API contract.
- It provides interactive endpoint documentation for faster integration and testing.

### PostgreSQL
- Primary relational database for invoices, LLM attempts, filters, and dashboard aggregations.
- Strong fit for indexing and grouped queries required by the reporting endpoints.

### Prisma
- ORM and migration tool for schema evolution and type-safe database access in TypeScript.
- Used to model `invoices` and `llm_attempts` and keep migrations versioned.

### Zod
- `Zod` is used for runtime schema validation and parsing.
- It helps validate LLM responses and request/query payloads with explicit, type-safe rules.

### Docker
- Standardized local/dev environment for infrastructure components (especially PostgreSQL).
- Helps keep setup consistent across machines and future CI/CD pipelines.

### pnpm
- Package manager for monorepo/workspace dependency management.
- Fast installs and deterministic lockfile behavior.

### Testing with Jest
- `Jest` is used for unit and integration/e2e tests.
- Covers validation rules, derived calculations, retries, persistence, and endpoint behavior.

### LLM Provider: ChatGPT (Primary)
- ChatGPT is the primary multimodal provider for PDF extraction.
- The codebase should keep a provider-agnostic abstraction so the model/provider can be swapped later with minimal impact.

