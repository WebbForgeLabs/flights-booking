# Flights Zephyr

Public booking funnel for a round-trip flight: search, offers, review, fake-card checkout, and a reservation id `FZ-XXXXXXXX`. No account and no tenant ([ADR-0002](docs/adr/0002-booking-slice-no-account.md)). UI, living docs, code identifiers, and API wire are English ([ADR-0006](docs/adr/0006-english-language.md), [ADR-0007](docs/adr/0007-english-code-and-wire.md)).

## Live surfaces

| Surface | Where |
| --- | --- |
| API | [`https://flights-api-production-5dc7be17.up.railway.app`](https://flights-api-production-5dc7be17.up.railway.app) — `GET /health` returns `{"ok":true,"store":"postgres"}` ([docs/api-host.md](docs/api-host.md)) |
| Web | Zephyr Cloud via vinext. Production is a **manual tag**, never automatic on merge ([ADR-0003](docs/adr/0003-web-on-zephyr-via-vinext.md), [ADR-0004](docs/adr/0004-delivery-via-pr-and-zephyr-ci.md)). Always use the current `web-zephyr` preview host from the job log; old hosts do not get new code. |

## Quick start

Requires **Node 22+** and **npm** (CI uses Node 22).

```bash
npm ci

# Terminal 1 — API (MemoryStore if DATABASE_URL is unset)
API_PORT=3022 npm run api:start

# Terminal 2 — web (override avoids the Railway origin baked into wrangler)
FZ_SERVER_API_URL_OVERRIDE=http://localhost:3022 SERVER_API_URL=http://localhost:3022 \
  PORT=3021 npm run web:dev
```

Open **http://localhost:3021**, search GRU→GIG, and continue through checkout. With local Postgres, export `DATABASE_URL` and run `npm run migrate` before starting the API. Optional: set `DUFFEL_API_TOKEN` for Duffel sandbox offers; any failure (or no token) falls back to the local catalog.

## Product funnel

One adult, round trip, BRL, business dates in `America/Sao_Paulo`. The charged amount is always the offer stored on the server. PAN and CVV are never persisted; only the last four digits are. Fake cards: `4242424242424242` approves, `4000000000000002` declines and creates no reservation.

```mermaid
flowchart LR
  Search["Search /"] --> Offers["Offers /flights"]
  Offers --> Review["Review /review"]
  Review --> Checkout["Checkout /checkout"]
  Checkout -->|"4242... approved"| Confirm["Confirmation /reservations FZ-"]
  Checkout -->|"4000... declined"| Checkout
```

Old confirmation links under `/reservas/:id` redirect to `/reservations/:id`.

## Architecture

The web runs as a Cloudflare Worker on Zephyr (`vinext` + `withZephyr()`). The API is Fastify on Railway with Postgres. On Zephyr, the browser talks to the API through **Server Actions** (allowlisted roots: `health`, `searches`, `selections`, `reservations`) because Cloudflare returns 1003 for App Router Route Handlers under `/api/*`. The route handler at [`apps/web/app/api/[...path]/route.ts`](apps/web/app/api/[...path]/route.ts) remains for local and unit tests ([docs/api-host.md](docs/api-host.md)).

```mermaid
flowchart TB
  Browser["Browser"] --> Worker["Zephyr Worker vinext"]
  Worker -->|"Server Action allowlist"| Api["Fastify apps/api"]
  Api --> Domain["libs/domain"]
  Api --> Contracts["libs/api-contracts"]
  Api --> Db["libs/db"]
  Api --> Pay["libs/payments fake adapter"]
  Db --> Pg["Postgres or MemoryStore"]
  Api --> Flights["Duffel sandbox or local catalog"]
```

Flight source: with `DUFFEL_API_TOKEN`, Duffel sandbox; any failure, or no token, falls back to the local catalog.

## Technical decisions

| Decision | Why | Where |
| --- | --- | --- |
| Anonymous funnel, no tenant | Minimal slice without auth | [ADR-0002](docs/adr/0002-booking-slice-no-account.md) |
| Web on vinext + Zephyr; API elsewhere | Zephyr hosts the SSR Worker; API needs Postgres and I/O | [ADR-0003](docs/adr/0003-web-on-zephyr-via-vinext.md) |
| Ship via PR + Zephyr CI | Immutable preview per build; protected `main` | [ADR-0004](docs/adr/0004-delivery-via-pr-and-zephyr-ci.md) |
| Security CI, advisory until green | OWASP-oriented jobs without deploy automation | [ADR-0008](docs/adr/0008-security-ci.md) |
| Server Actions as BFF | CF 1003 on Route Handlers; page POST already hits the Worker | [`api-actions.ts`](apps/web/features/booking/api-actions.ts), [`proxy-api.ts`](apps/web/lib/proxy-api.ts) |
| CSRF double-submit `fz_csrf` + `x-csrf-token` | No session; unsafe methods need cookie and header | API `csrf` hook, seeded in `invokeApi` |
| Rate limit per IP on every POST | Searches, selections, and reservations each have a budget | [`rate-limits.ts`](apps/api/src/lib/rate-limits.ts) |
| Price only from the server | Checkout body never sets amount | reservations route |
| PAN/CVV never persisted | Only last 4 digits in the DB | `libs/payments`, reservations |
| Business dates in `America/Sao_Paulo` | Never a UTC slice of `new Date()` | `libs/domain` dates |
| Offer IDs `randomUUID()` per search | Catalog IDs are not global primary keys | [`searches.ts`](apps/api/src/routes/searches.ts) |
| `SERVER_API_URL` in wrangler `vars` | Worker reads the API origin | [`wrangler.jsonc`](apps/web/wrangler.jsonc) |
| English filenames, code, and wire | DB physical names stay Portuguese until a later ADR | [ADR-0007](docs/adr/0007-english-code-and-wire.md) |

## Delivery

`main` is protected. Changes enter by PR with squash merge. Required checks today: `check` and `web-zephyr`. Security jobs run from [`.github/workflows/security.yml`](.github/workflows/security.yml) and stay advisory until a green run, then they are added on `main` ([ADR-0008](docs/adr/0008-security-ci.md)). `deploy.yml` stays deferred. API hosting is Railway (Docker + migrate), separate from the Zephyr web deploy.

```mermaid
flowchart LR
  Pr["Pull request squash to main"] --> Check["check"]
  Pr --> Preview["web-zephyr preview"]
  Pr --> Security["security.yml advisory"]
  Preview --> Tag["Manual Zephyr production tag"]
  ApiImage["Railway Docker plus migrate"] --> ApiHost["API origin"]
```

### Smoke check

1. Open the latest `web-zephyr` preview.
2. Search GRU→GIG and confirm offers load.
3. In the network tab, expect a Server Action POST to the page URL, not `/api/searches`.
4. Complete checkout with `4242…` and confirm an `FZ-` id.
5. API health is the Railway curl: `curl -fsS https://flights-api-production-5dc7be17.up.railway.app/health`. `GET /api/health` on the preview may return 1003; that is expected.

## Repo map

| Path | Role |
| --- | --- |
| [`apps/web`](apps/web) | vinext (Next 16 API) on Zephyr, port 3021 — no `fs`, no `pg`; talks to the API via Server Actions |
| [`apps/api`](apps/api) | Fastify, port 3022 — `app.ts` only composes |
| [`libs/domain`](libs/domain) | Pure rules (dates, Luhn, `FZ-` codes) — no npm, no I/O |
| [`libs/api-contracts`](libs/api-contracts) | Zod schemas and error envelope |
| [`libs/db`](libs/db) | `Store`, `MemoryStore`, `PgStore`, immutable migrations |
| [`libs/payments`](libs/payments) | Payment port and fake adapter — PAN and CVV never persist |
| [`docs/adr`](docs/adr) | Accepted decisions |
| [`.specs/features/flight-booking`](.specs/features/flight-booking) | EARS spec, design, tasks |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Required: `check`, `web-zephyr` |
| [`.github/workflows/security.yml`](.github/workflows/security.yml) | Advisory OWASP-oriented jobs (ADR-0008) |

Nx module boundaries are enforced by ESLint. Caps: 320 lines per file, 160 per function.

## Checks

```bash
npm run lint
npm run typecheck
npm run test:domain
npm run test:api
npm run test:web
npm run test:e2e   # Playwright starts API + web with FZ_SERVER_API_URL_OVERRIDE
```

Postgres suite (needs `DATABASE_URL`): `npm run test:pg`.

## Out of scope

Login, RBAC, tenant, real charges, email, ticket issue, baggage, seats, multi-passenger, one-way, and automatic production promotion.

## Where the proof is

- Agent charter: [AGENTS.md](AGENTS.md)
- Decisions: [docs/adr/](docs/adr/)
- Spec and tasks: [.specs/features/flight-booking/](.specs/features/flight-booking/)
- API host: [docs/api-host.md](docs/api-host.md)
- Branch protection: [docs/branch-protection.md](docs/branch-protection.md)
- Review checklist: [docs/review-guidelines.md](docs/review-guidelines.md)
