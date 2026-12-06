# Flights Zephyr

Public flight booking funnel: search, list, review, checkout with a fake card, and reservation ID `FZ-XXXXXXXX`. No account and no tenant ([ADR-0002](docs/adr/0002-booking-slice-no-account.md)). UI, living docs, code identifiers, and API wire are English ([ADR-0006](docs/adr/0006-english-language.md), [ADR-0007](docs/adr/0007-english-code-and-wire.md)).

## Architecture

```text
Browser
  │  Server Action POST (document `/`, not `/api/*`)
  ▼
Zephyr Worker (vinext / App Router)
  │  SERVER_API_URL + CSRF (fz_csrf / x-csrf-token)
  ▼
Railway API (Fastify, apps/api)
  │
  ▼
Postgres (PgStore)  — local without DATABASE_URL: MemoryStore
```

On Zephyr/Cloudflare, **Route Handlers** under `/api/*` (and `/bff/*`) get **1003** at the edge. The production path is **Server Actions** on the page Worker → Railway. The handler [`apps/web/app/api/[...path]/route.ts`](apps/web/app/api/[...path]/route.ts) remains for local SEG tests only.

## Technical decisions

| Decision | Why | Where |
| --- | --- | --- |
| Anonymous funnel, no tenant | Minimal slice without auth | [ADR-0002](docs/adr/0002-booking-slice-no-account.md) |
| Web on vinext + Zephyr; API elsewhere | Zephyr hosts the SSR Worker; API needs Postgres/I/O | [ADR-0003](docs/adr/0003-web-on-zephyr-via-vinext.md) |
| Ship via PR + Zephyr CI | Immutable preview per build; protected `main` | [ADR-0004](docs/adr/0004-delivery-via-pr-and-zephyr-ci.md) |
| Server Actions as BFF | CF 1003 on Route Handlers; page POST already hits the Worker | [`api-actions.ts`](apps/web/features/booking/api-actions.ts), [`proxy-api.ts`](apps/web/lib/proxy-api.ts), [docs/api-host.md](docs/api-host.md) |
| Allowlist `health\|searches\|selections\|reservations` | Minimal proxy surface | `proxy-api.ts` / route handler |
| CSRF double-submit `fz_csrf` + `x-csrf-token` | No session; unsafe methods need cookie + header | API `csrf` + seed in `invokeApi` |
| Price only from the server | Checkout body never sets amount | funnel invariant / checkout |
| PAN/CVV never persisted | Only last 4 digits in the DB | `libs/payments`, reservations |
| Business dates in `America/Sao_Paulo` | Never a UTC slice of `new Date()` | `libs/domain` dates |
| Offer IDs `randomUUID()` per search | Catalog IDs (`cat-GRUGIG-N`) are not global PKs | [`searches.ts`](apps/api/src/routes/searches.ts) |
| Migrations on Railway deploy | Missing tables → `500 relation "buscas" does not exist` | `npm run migrate`, `railway.toml` `preDeployCommand` |
| `SERVER_API_URL` in wrangler `vars` | Worker reads API origin; code fallback if var missing at runtime | [`wrangler.jsonc`](apps/web/wrangler.jsonc), `proxy-api.ts` |
| Local e2e: `FZ_SERVER_API_URL_OVERRIDE` | wrangler points at Railway; Playwright needs `localhost:3022` | [`vite.config.ts`](apps/web/vite.config.ts), [`playwright.config.ts`](playwright.config.ts) |
| English UI and living docs | Team standard | [ADR-0006](docs/adr/0006-english-language.md) |
| English filenames, code, and API wire | Team standard; DB physical names stay PT until a later ADR | [ADR-0007](docs/adr/0007-english-code-and-wire.md) |

Accepted ADRs keep their technical decisions; language-only ADR edits are allowed under ADR-0006; wire/filename English is ADR-0007. API ops detail: [docs/api-host.md](docs/api-host.md).

## Local ports

| Service | Port | Command |
| --- | --- | --- |
| Web (`apps/web`) | 3021 | `npm run web:dev` |
| API (`apps/api`) | 3022 | `API_PORT=3022 npm run api:start` |

## Local

```bash
npm ci

# Terminal 1 — API (MemoryStore if DATABASE_URL is unset)
API_PORT=3022 npm run api:start

# Terminal 2 — web (override avoids the Railway origin baked into wrangler)
FZ_SERVER_API_URL_OVERRIDE=http://localhost:3022 SERVER_API_URL=http://localhost:3022 \
  PORT=3021 npm run web:dev
```

Open `http://localhost:3021`, search GRU→GIG, continue through checkout. Approval test card: `4242424242424242` (any CVV, future expiry). Decline: `4000000000000002`.

With local Postgres: export `DATABASE_URL` and run `npm run migrate` before starting the API.

## Tests

```bash
npm run lint          # ESLint + Nx boundaries
npm run typecheck     # tsc API + web
npm run test:domain
npm run test:api
npm run test:web
npm run test:e2e      # Playwright starts API + web with FZ_SERVER_API_URL_OVERRIDE
```

## Deploy

### Web (Zephyr)

- CI job `web-zephyr`: `npm run build:web` with secret `ZEPHYR_CI_TOKEN` ([ADR-0003](docs/adr/0003-web-on-zephyr-via-vinext.md), [ADR-0004](docs/adr/0004-delivery-via-pr-and-zephyr-ci.md)).
- Preview: in the job log, line `https://….zephyrcloud.app`. **Always use the current build host** — old URLs (e.g. `…-127-…`) do not get new code.
- `SERVER_API_URL` lives in [`apps/web/wrangler.jsonc`](apps/web/wrangler.jsonc) `vars` (not a GitHub secret, not `ZE_PUBLIC_*`).

### API (Railway)

- Docker at repo root (`Dockerfile` + [`railway.toml`](railway.toml)); service `flights-api`.
- Variables: `DATABASE_URL`, `TRUST_PROXY=1`, optional `DUFFEL_API_TOKEN`.
- Migrate: `preDeployCommand`, or if tables are missing `railway ssh -- npm run migrate` (internal network).
- Current origin: `https://flights-api-production-5dc7be17.up.railway.app`
- Details: [docs/api-host.md](docs/api-host.md).

```bash
curl -fsS https://flights-api-production-5dc7be17.up.railway.app/health
# expect: {"ok":true,"store":"postgres"}
```

## Live smoke (Zephyr)

1. Open the **latest** `web-zephyr` preview (not an old host).
2. Search GRU→GIG → Offers.
3. Network: Server Action POST to `/` (or the current page), **not** `/api/searches`.
4. Optional: complete funnel to `FZ-……` with card `4242…`.
5. `GET /api/health` on the preview may still be 1003 — expected; API health is the Railway curl above.

## Where context lives

- Agent brief: [AGENTS.md](AGENTS.md)
- Decisions: [docs/adr/](docs/adr/)
- Spec and tasks: [.specs/features/flight-booking/](.specs/features/flight-booking/)
- Branch protection: [docs/branch-protection.md](docs/branch-protection.md)
- API host: [docs/api-host.md](docs/api-host.md)
