# Web UI

## Run

From repository root:

```bash
pnpm --filter web dev
```

Build:

```bash
pnpm --filter web build
```

## Required env vars

- API base URL comes from `VITE_API_BASE_URL` (`src/core/api/http-client.ts`).
- Default is `/api`.
- In local dev, `vite.config.ts` proxies `/api` to `http://localhost:3000`.
- For separate web/api services in production, set:
  - `VITE_API_BASE_URL=https://<api-service-domain>/api`

## Integration rules applied

- Source of truth: `apps/web/integration.md`.
- HTTP and error normalization from `src/core/api/http-client.ts`.
- Endpoint wrappers from `src/core/api/api-service.ts`.
- Types from `src/core/types/api-contract.ts`.
- Upload timeout override kept at `60s`.

## i18n

- Provider: `src/core/i18n/provider.tsx`.
- Supported locales: `pt-BR`, `en`.
- Locale key in storage: `lumi-locale`.
- `<html lang>` stays in sync with active locale.
- All UI strings come from `src/core/i18n/translations.ts`.

## Adding new translations

1. Add keys in both locale objects in `translations.ts`.
2. Consume using `useI18n()` inside components.
3. Keep keys grouped by feature (`dashboard`, `bills`, `upload`, `details`).
