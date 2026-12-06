# AGENTS.md

Context brief for AI agents in this repository. Read before changing code.

## What this is

Public flight booking funnel: search, list, review, checkout with a fake card, and reservation ID `FZ-XXXXXXXX`. No account and no tenant (ADR-0002). UI and living docs are English (ADR-0006); filenames, code identifiers, and API wire are English (ADR-0007).

## Structure

| Path | Role | Main rule |
| --- | --- | --- |
| `libs/domain` | pure rules (dates, Luhn, FZ- code) | no npm, no I/O |
| `libs/api-contracts` | Zod schemas and error envelope | only `zod` and domain |
| `libs/db` | `Store`, `MemoryStore`, `PgStore`, migrations | parameterized SQL; immutable migrations |
| `libs/payments` | payment port and fake adapter | PAN and CVV never persist |
| `apps/api` | Fastify, port 3022 | `app.ts` only composes |
| `apps/web` | vinext (Next 16 API) on Zephyr, port 3021 | no `fs`, no `pg`; Server Actions → Railway (`SERVER_API_URL`); `/api` Route Handlers for local SEG only |
| `docs/adr` | accepted decisions | language-only edits allowed (ADR-0006); wire/filenames English (ADR-0007); technical changes need a new ADR |

Nx boundaries are enforced by ESLint (`@nx/enforce-module-boundaries`). Caps: 320 lines per file, 160 per function.

## Invariants

1. The charged price is always the offer stored on the server. The checkout body never sets amount.
2. Business dates use `America/Sao_Paulo`. Never a UTC slice of `new Date()`.
3. PAN and CVV never appear in responses, logs, or the database. Only the last 4 digits are persisted.
4. `main` is protected: changes enter via PR with squash merge.
5. GitHub Actions are pinned by 40-character SHA.

## Commands

```bash
npm ci
npm run lint        # ESLint + Nx boundaries
npm run typecheck   # tsc for API and web
npm run build:web   # vinext build with withZephyr()
npm run test:domain | test:api | test:web
```

Web deploy: Zephyr Cloud via CI; GitHub secret `ZEPHYR_CI_TOKEN` maps to env `ZE_CI_TOKEN` (ADR-0003, ADR-0004).
API deploy: Railway + Postgres; see `docs/api-host.md`. On Zephyr the browser does not use `/api/*` (CF 1003) — it uses Server Actions.

## Where the proof is

- EARS spec: `.specs/features/flight-booking/spec.md`
- Tasks and checks: `.specs/features/flight-booking/tasks.md`
- Decisions: `docs/adr/`
