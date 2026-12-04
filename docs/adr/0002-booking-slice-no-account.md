# ADR-0002: The first product slice is the booking funnel, with no account or tenant

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

[ADR-0001](0001-blueprint-origin.md) left tenancy and product decisions to the product repository. This repository's first slice is a public flight booking funnel: search, results, review, simulated checkout, and a reservation ID. The flow has no authenticated user.

## Decision

- No session, login, RBAC, or tenant in this slice. The blueprint's transport controls (CSP nonce, allowlisted BFF, double-submit CSRF, rate limiting, and logging without request bodies) still apply to anonymous traffic.
- The blueprint's `BillingPort` is for SaaS subscriptions. Flight payments use a new port in `libs/payments`, with only a fake adapter, following the design in the blueprint's ADR-0012.
- Flight source: the local catalog by default; Duffel in sandbox mode with a test `DUFFEL_API_TOKEN`. Expedia Rapid requires a partnership, and Amadeus Self-Service shut down on July 17, 2026.
- The `tlc-spec-driven` Python scripts are not in this repository. The spec in `.specs/features/flight-booking/` follows the EARS format from doc 06, and the approval quote is the user's actual wording.

## Consequences

- When accounts are introduced, tenancy and RBAC will be covered by a new ADR; the tables in this slice will gain an owner column through a new numbered migration.
- The fake payment adapter is not suitable for production. Switching to a real provider requires a new adapter, with no route changes.
