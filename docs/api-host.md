# API host (Railway)

Operational notes for hosting `apps/api` outside Zephyr ([ADR-0003](adr/0003-web-em-zephyr-via-vinext.md)).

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

## Web BFF (Zephyr → Railway)

The browser calls same-origin `/api/...`. The Worker BFF ([`apps/web/app/api/[...path]/route.ts`](../apps/web/app/api/[...path]/route.ts)) proxies allowlisted roots (`health`, `buscas`, `selecoes`, `reservas`) to the API using `process.env.SERVER_API_URL`. With `assets.run_worker_first: true`, `/api/*` is intended to reach the Worker on Zephyr (a `/bff` rename hit CF `1003` and was reverted).

| Where | How |
| --- | --- |
| **Production / Zephyr preview** | [`apps/web/wrangler.jsonc`](../apps/web/wrangler.jsonc) → `vars.SERVER_API_URL` (Worker runtime) |
| **Local / Playwright** | `FZ_SERVER_API_URL_OVERRIDE=http://localhost:3022` (read by [`apps/web/vite.config.ts`](../apps/web/vite.config.ts) to override wrangler `vars` in vite/e2e only) |

**Do not** set this as:

- a GitHub Actions secret (repo secret `ZEPHYR_CI_TOKEN` is only for Zephyr deploy auth), or
- a Zephyr dashboard `ZE_PUBLIC_*` override (the BFF does not read that prefix).

Current production value:

`https://flights-api-production-5dc7be17.up.railway.app`

BFF path is `/api` (App Router under `apps/web/app/api`). Keep `assets.run_worker_first: true` in wrangler so Assets do not bypass the Worker for those routes.

## Local vs host

- Local without `DATABASE_URL`: MemoryStore (dev/e2e).
- Host: always Postgres + migrate on deploy.

## Smoke checklist

API direct:

```bash
curl -fsS https://flights-api-production-5dc7be17.up.railway.app/health
# expect: {"ok":true,"store":"postgres"}
```

Via Zephyr preview (BFF):

```bash
curl -fsS "https://<zephyr-preview-host>/api/health"
# expect: {"ok":true,"store":"postgres"}
```

Optional: open the preview, search GRU→GIG, confirm offers load.

## Evidence (2026-12-02)

- Project: `precious-balance` (Railway free/trial — new project blocked by plan limits).
- Service: `flights-api` (isolated DB `flights_zephyr` on shared Postgres volume).
- Public origin: `https://flights-api-production-5dc7be17.up.railway.app`
- Smoke API: `curl -fsS …/health` → `{"ok":true,"store":"postgres"}` (also `/health/ready`).
- Deployment: `0bd8c0f9-5f8d-4b73-92b5-e50b4eeac880` SUCCESS.
- Worker wiring: `SERVER_API_URL` in `apps/web/wrangler.jsonc` `vars` + `assets.run_worker_first: true` (#8–#10).
- Zephyr BFF smoke: **FAIL / BLOCKED** on preview
  `https://di-go-bolina-127-flights-zephyr-flights-booking-w-b522f4e00-ze.zephyrcloud.app`
  - `GET /` → 200 (HTML ok)
  - `GET /api/health` → **403** Cloudflare `error code: 1003` (curl and in-page `fetch`)
  - Railway direct `/health` → `{"ok":true,"store":"postgres"}`
  - Conclusion: wrangler vars + BFF under `/api` are correct in repo; Zephyr/CF Assets still do not invoke the Worker for `/api/*` on this preview host. Needs Zephyr/CF routing fix outside this app’s URL wiring.
