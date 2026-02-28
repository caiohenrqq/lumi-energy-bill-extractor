# Web Integration Guide (AI Agent)

This folder is intentionally stripped of UI/design code.

Use this guide to rebuild any UI by consuming the existing integration layer:
- `src/core/api/http-client.ts`
- `src/core/api/api-service.ts`
- `src/core/types/api-contract.ts`

## 1) Base setup

- API base URL is `/api` (configured in `http-client.ts`).
- Global request timeout is `20s`.
- Upload endpoint timeout override is `60s`.
- Axios interceptor already normalizes errors and returns localized fallback messages (pt/en based on `document.documentElement.lang` or browser language).

## 2) Available API calls

From `apiService`:

- `getHealth()`
  - GET `/health`
  - returns `HealthResponse`.

- `uploadBill(file: File)`
  - POST `/bills` (multipart/form-data)
  - returns `BillUploadResponse`.

- `listBills(params)`
  - GET `/bills`
  - cursor pagination (`pageInfo.nextCursor`, `limit`).

- `retryBill(billId)`
  - POST `/bills/:billId/retry` with `{ confirm: true }`.

- `listAttempts(billId)`
  - GET `/bills/:billId/attempts`.

- `getEnergyDashboard(params)`
  - GET `/dashboards/energy`.

- `getFinanceDashboard(params)`
  - GET `/dashboards/finance`.

## 3) Main response contracts

Use types in `src/core/types/api-contract.ts`:

- `BillListItem`, `BillsListResponse`, `BillUploadResponse`
- `EnergyDashboardResponse`, `FinanceDashboardResponse`
- `LlmAttempt`, `HealthResponse`

## 4) Rebuild recommendations for AI agent

If regenerating UI, keep this separation:

- `core/api/*`: transport + endpoint wrappers (already present)
- `core/types/*`: DTO contracts (already present)
- `modules/*`: feature state/use-cases
- `shared/ui/*`: reusable presentational components
- `shared/layout/*`: app shell only

Do not couple UI formatting/parsing inside `api-service`.

## 5) i18n integration (pt-BR default + en)

Implement i18n with these rules:

1. Default locale must be `pt-BR`.
2. Persist locale in `localStorage` (`lumi-locale`).
3. Keep `<html lang="...">` in sync with active locale.
4. Provide at least: `pt-BR`, `en`.
5. Never hardcode user-facing strings in components.
6. Use locale for date/currency formatting.

## 6) Error UX rules

- Show API errors from thrown `Error.message`.
- Timeout messages are already localized by interceptor.
- For long-running upload flows, keep UI timeout >= back-end processing window (currently upload is 60s).

## 7) Suggested UI flows

### Upload
1. User selects PDF.
2. Optional preview before submit.
3. Call `uploadBill(file)`.
4. Show success/error feedback modal.
5. On success, navigate to bills list and refresh.

### Bills list
1. Call `listBills({ limit, cursor, customerNumber? })`.
2. Render status chips (`PENDING|SUCCESS|FAILURE`).
3. Retry action -> `retryBill(id)`.
4. Next page from `pageInfo.nextCursor`.

### Dashboard
1. Parallel fetch:
   - `getEnergyDashboard(params)`
   - `getFinanceDashboard(params)`
2. Merge/format for cards and trend sections.
