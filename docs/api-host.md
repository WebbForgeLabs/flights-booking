# API host (Railway)

Operational notes for hosting `apps/api` outside Zephyr ([ADR-0003](adr/0003-web-on-zephyr-via-vinext.md)).

## Stack

| Piece | Choice |
| --- | --- |
| Host | Railway |
| Runtime | Docker (`Dockerfile`) from monorepo root |
| DB | Railway Postgres → `DATABASE_URL` |
| Migrate | `preDeployCommand`: `npm run migrate` |
| Health | `GET /health` (and `/health/ready`) |
| Listen | `0.0.0.0`, port `PORT` (Railway) or `API_PORT` |

## Service variables (API)

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference) — here: dedicated DB `flights_zephyr` |
| `TRUST_PROXY` | `1` |
| `DUFFEL_API_TOKEN` | optional test token |

Railway injects `PORT`. Do not hard-code a public port in the process.

## Web → Railway (Zephyr)

Zephyr/Cloudflare returns **1003** for App Router **Route Handlers** under `/api/*` (and `/bff/*`). The production path is **Server Actions** on the page Worker:

1. Browser → Server Action POST to the document URL (Worker already serves pages).
2. Action → Railway via `SERVER_API_URL` ([`apps/web/features/booking/api-actions.ts`](../apps/web/features/booking/api-actions.ts) → shared [`apps/web/lib/proxy-api.ts`](../apps/web/lib/proxy-api.ts)).
3. Allowlisted roots only: `health`, `searches`, `selections`, `reservations`. CSRF cookie `fz_csrf` is seeded and forwarded for unsafe methods.

[`apps/web/app/api/[...path]/route.ts`](../apps/web/app/api/[...path]/route.ts) remains for local/unit SEG tests; it is **not** the Zephyr browser path.

| Where | How |
| --- | --- |
| **Production / Zephyr preview** | [`apps/web/wrangler.jsonc`](../apps/web/wrangler.jsonc) → `vars.SERVER_API_URL` (Worker runtime) |
| **Local / Playwright** | `FZ_SERVER_API_URL_OVERRIDE=http://localhost:3022` (read by [`apps/web/vite.config.ts`](../apps/web/vite.config.ts) to override wrangler `vars` in vite/e2e only) |

**Do not** set this as:

- a GitHub Actions secret (repo secret `ZEPHYR_CI_TOKEN` is only for Zephyr deploy auth), or
- a Zephyr dashboard `ZE_PUBLIC_*` override (the BFF does not read that prefix).

Current production value:

`https://flights-api-production-5dc7be17.up.railway.app`

## Local vs host

- Local without `DATABASE_URL`: MemoryStore (dev/e2e).
- Host: always Postgres + migrate on deploy.

## Smoke checklist

API direct:

```bash
curl -fsS https://flights-api-production-5dc7be17.up.railway.app/health
# expect: {"ok":true,"store":"postgres"}
```

Via Zephyr preview:

- Do **not** expect `GET /api/health` to work (CF 1003 on Route Handlers).
- Open the preview, search GRU→GIG; Network should show a Next Server Action POST to `/` (or the current page), not `/api/searches`.
- Railway direct `/health` remains the store check.

## Evidence (2026-12-02)

- Project: `precious-balance` (Railway free/trial — new project blocked by plan limits).
- Service: `flights-api` (isolated DB `flights_zephyr` on shared Postgres volume).
- Public origin: `https://flights-api-production-5dc7be17.up.railway.app`
- Smoke API: `curl -fsS …/health` → `{"ok":true,"store":"postgres"}` (also `/health/ready`).
- Deployment: `0bd8c0f9-5f8d-4b73-92b5-e50b4eeac880` SUCCESS.
- Worker wiring: `SERVER_API_URL` in `apps/web/wrangler.jsonc` `vars` + `assets.run_worker_first: true` (#8–#10).
- Zephyr `/api` Route Handlers: **BLOCKED** by CF 1003 on preview (documented above).
- Mitigation: Server Actions (`invokeApi`) call Railway from the page Worker — bypasses `/api/*` edge routing.
- Railway direct `/health` → `{"ok":true,"store":"postgres"}`.
