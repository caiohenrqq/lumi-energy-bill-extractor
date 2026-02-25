# Technical Architecture

### Purpose

This document defines the architecture baseline for the API codebase.

The goals are:

- Enforce separation of concerns.
- Keep domain rules isolated from framework and infrastructure details.
- Make the codebase easy to understand, test, and scale.

### Architectural Style

The project follows a feature-first modular architecture.

Each feature lives inside `src/modules/<feature>` and is split by concern:

- `presentation`
- `application`
- `domain`
- `infrastructure`

# Layer Responsibilities

### `presentation` (HTTP layer)

This layer is responsible for:

- Controllers and route handlers.
- DTOs and transport mapping.
- Translating use-case results/errors to HTTP responses.

This layer must not contain business rules.

### `application` (use-case layer)

This layer is responsible for:

- Use-case orchestration.
- Transaction/application flow.
- Invoking domain services and repository/provider ports.

This layer coordinates behavior but should keep core rule definitions in `domain`.

### `domain` (business rules layer)

This layer is responsible for:

- Entities and value objects.
- Domain services and policies.
- Domain errors and invariants.
- Domain-level interfaces (ports).

This layer must be framework-agnostic:

- No NestJS decorators.
- No HTTP exceptions.
- No Prisma/OpenAI-specific types.

### `infrastructure` (adapter layer)

This layer is responsible for:

- Prisma repositories.
- LLM provider clients.
- Storage integrations.
- Any external systems or SDK bindings.

This layer implements interfaces defined by `application` and/or `domain`.

# Global Folders

### `src/core`

`core` contains app-wide technical setup and cross-feature platform configuration.

Examples:

- Environment schema and validation.
- App configuration service.
- Bootstrap-level docs setup (Swagger).

`core` is not a place for feature business logic.

### `src/shared`

`shared` contains stable building blocks reused by multiple features.

Examples:

- Cross-feature constants.
- Shared date/time helpers.
- Shared primitive types.

Use `shared` only for truly reusable semantics. Feature-specific code must stay inside its feature module.

# Dependency Rules

### Allowed dependency direction

- `presentation` -> `application`
- `application` -> `domain`
- `infrastructure` -> (`application` and `domain` interfaces)

### Disallowed dependency direction

- `domain` -> `application`
- `domain` -> `presentation`
- `domain` -> `infrastructure`
- `application` -> `presentation`

# Where To Place New Code

### New endpoint

Place code in:

- `src/modules/<feature>/presentation`
- `src/modules/<feature>/application`
- `src/modules/<feature>/domain` (if new rules are needed)

### New business rule

Place code in:

- `src/modules/<feature>/domain`

### New database or external integration

Place code in:

- `src/modules/<feature>/infrastructure`

### New app-wide technical setup

Place code in:

- `src/core`

### New reusable utility across multiple features

Place code in:

- `src/shared`

Only if it is generic and stable enough for cross-feature reuse.
