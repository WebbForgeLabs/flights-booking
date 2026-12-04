# Design: flight-booking

## Layers

```mermaid
flowchart LR
  Browser --> Web[apps/web]
  Web -->|"Server Actions"| Api[apps/api]
  Web -.->|"local SEG only /api"| Api
  Api --> Contracts[libs/api-contracts]
  Api --> Domain[libs/domain]
  Api --> Db[libs/db]
  Api --> Pay[libs/payments]
  Db --> Pg[(Postgres 16)]
```

## Nx projects

| Project | Tags | Contents |
| --- | --- | --- |
| `domain` | `type:domain`, `scope:shared` | dates, Luhn, expiration, reservation ID, catalog offers |
| `api-contracts` | `type:contract`, `scope:shared` | Zod schemas and error codes |
| `db` | `type:infra`, `scope:api` | `Store`, `MemoryStore`, `PgStore`, migrations |
| `payments` | `type:infra`, `scope:api` | `PaymentPort`, `FakePaymentAdapter` |
| `api` | `type:app`, `scope:api` | Fastify, routes, Duffel provider |
| `web` | `type:app`, `scope:web` | Next.js App Router via vinext + Zephyr (ADR-0003), BFF, screens |

## API (Fastify, port 3022)

| Method and path | Effect |
| --- | --- |
| `POST /searches` | validates the request, generates offers (Duffel or catalog), stores the search, and returns `{ id, source, offers }` |
| `GET /searches/:id` | returns the same data, read from the store |
| `POST /selections` | `{ offerId }` creates a selection |
| `GET /selections/:id` | returns the full offer with segments |
| `POST /reservations` | `{ selectionId, traveler, card }` charges via `PaymentPort` and creates a reservation |
| `GET /reservations/:id` | returns the reservation by `FZ-` code |
| `GET /health`, `GET /health/ready` | liveness and store ping |

`app.ts` only wires together the clock, store, payment, flight provider, CSRF, rate limiting, error handlers, and route registration.

## CSRF for anonymous users

The first request without the cookie receives `Set-Cookie: fz_csrf=<token>` (client-readable, `SameSite=Lax`). On POST requests, `cookie.fz_csrf` is compared with `x-csrf-token` using `timingSafeEqual`. The BFF forwards `cookie` and `x-csrf-token` and rewrites `Set-Cookie` to remove `Domain`.

## Data

Migration `001_busca_oferta_reserva.sql`: `buscas`, `ofertas`, `trechos`, `selecoes`, and `reservas`, all relational tables, with `CHECK` constraints on price, direction, and code format. Physical SQL names stay Portuguese; the store maps English domain fields (ADR-0007).

## Web (vinext, Next.js 16 API surface, port 3021, Zephyr deployment)

Build: `vite.config.ts` uses `vinext()`, `cloudflare()`, and `withZephyr()` in that order; `wrangler.jsonc` points to `vinext/server/app-router-entry`. No `next.config.js` for the build. The web app has no filesystem at runtime: searches and reservations come from the API.

`app/page.tsx`, `app/flights`, `app/review/[selectionId]`, `app/checkout/[selectionId]`, `app/reservations/[id]`: thin pages that render components in `features/booking/`. Server Actions call Railway via `invokeApi`; CSRF is seeded and forwarded for unsafe methods.

## Flight provider

`FlightProvider.search(search) => Promise<{ source, offers }>`. `DuffelProvider` calls `POST /air/offer_requests` with `return_offers=true` and a 15 s timeout. `CatalogProvider` produces deterministic results from the origin, destination, and dates. Any Duffel error triggers a fallback to the catalog.
