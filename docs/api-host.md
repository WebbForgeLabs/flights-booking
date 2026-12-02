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
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference) |
| `TRUST_PROXY` | `1` |
| `DUFFEL_API_TOKEN` | optional test token |

Railway injects `PORT`. Do not hard-code a public port in the process.

## Web BFF (Zephyr)

Set `SERVER_API_URL` on the Zephyr web build/runtime to the public API origin (no trailing slash), e.g. `https://<api>.up.railway.app`. The BFF in `apps/web/app/api/[...path]/route.ts` proxies only allowlisted roots (`health`, `buscas`, `selecoes`, `reservas`). Browser traffic stays same-origin on the web; no browser CORS to the API is required.

## Local vs host

- Local without `DATABASE_URL`: MemoryStore (dev/e2e).
- Host: always Postgres + migrate on deploy.

## Smoke

```bash
curl -fsS "$SERVER_API_URL/health"
# expect: {"ok":true,"store":"postgres"}
```

## Evidence (2026-12-02)

- Project: `precious-balance` (Railway free/trial — new project blocked by plan limits).
- Service: `flights-api` (isolated DB `flights_zephyr` on shared Postgres volume).
- Public origin: `https://flights-api-production-5dc7be17.up.railway.app`
- Smoke: `curl -fsS …/health` → `{"ok":true,"store":"postgres"}` (also `/health/ready`).
- Deployment: `0bd8c0f9-5f8d-4b73-92b5-e50b4eeac880` SUCCESS.
- Zephyr BFF: set `SERVER_API_URL=https://flights-api-production-5dc7be17.up.railway.app` on the web runtime when wiring production.
