# Context: flight-booking

## Product decisions (already made)

| ID | Decision | Source |
| --- | --- | --- |
| AD-001 | Public funnel with no account or tenant | Original user request; ADR-0002 |
| AD-002 | English UI, BRL currency, 1 adult, round-trip; English filenames/code/wire | Original request; planning assumption; UI/docs ADR-0006; wire/filenames ADR-0007 |
| AD-003 | Flights: local catalog by default, Duffel in test mode if `DUFFEL_API_TOKEN` is available | Expedia Rapid requires a partnership; Amadeus Self-Service shut down on 2026-07-17 |
| AD-004 | Simulated payments only, behind `libs/payments` | Original request ("fake data") |
| AD-005 | Card `4242424242424242` is approved; `4000000000000002` is declined | Approved plan |
| AD-006 | The price comes from the offer stored on the server, never from the request body | App invariant (AGENTS.md) |
| AD-007 | Web app hosted on Zephyr Cloud via vinext (Next 16 API surface); API outside Zephyr | Zephyr is required for this app; ADR-0003 |

## App invariants

- Nx boundaries: `apps/web` only imports `scope:shared`; `libs/domain` has no npm dependencies; `libs/api-contracts` uses only `zod`
- ESLint limits: 320 lines per file and 160 per function
- Rules that affect what the user sees live in `libs/domain` or `apps/api`
- Business dates use `America/Sao_Paulo`, never a UTC date slice
- Parameterized SQL, relational tables, no JSONB

## Out of scope

See `.prd/flight-booking.md`.
