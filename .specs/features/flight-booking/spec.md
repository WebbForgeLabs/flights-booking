# Spec: flight-booking

**Approved**: 2026-11-30 - user: "Implement the plan as specified, it is attached for your reference."

EARS notation. Criterion IDs keep stable historical prefixes (`BUSCA`, `SEL`, `PAG`, `SEG`, `UI`) plus a two-digit number — not remapped when wire/filenames went English (ADR-0007). Each criterion has a check in `tasks.md`.

## Search

- **BUSCA-01** WHEN the visitor submits a valid origin, destination, departure date, and return date THEN the system SHALL store the search, generate offers, and return the search ID along with the offers and the source (`catalog` or `duffel`).
- **BUSCA-02** WHEN the origin is the same as the destination THEN the system SHALL respond with `400 same_origin_destination` (or `invalid_body` when the body fails schema).
- **BUSCA-03** WHEN the departure date is before today in `America/Sao_Paulo` THEN the system SHALL respond with `400 invalid_body`.
- **BUSCA-04** WHEN the return date is before the departure date THEN the system SHALL respond with `400 invalid_body`.
- **BUSCA-05** WHEN the IATA code pair is valid but no predefined route exists THEN the system SHALL return generated offers, never an empty list.
- **BUSCA-06** WHEN `DUFFEL_API_TOKEN` is set and the call fails THEN the system SHALL use the catalog and store `source: catalog`.
- **BUSCA-07** WHEN the request body contains an unknown field THEN the system SHALL ignore it.

## Selection and review

- **SEL-01** WHEN the visitor chooses an existing offer THEN the system SHALL create a selection and return its ID.
- **SEL-02** WHEN the offer does not exist THEN the system SHALL respond with `404 selection_not_found`.
- **SEL-03** WHEN the visitor opens the review for a selection THEN the system SHALL return the round-trip itinerary and the total in cents.

## Payment and reservation

- **PAG-01** WHEN the traveler and card details are valid and the card number is `4242424242424242` THEN the system SHALL create the reservation and return `reservationId` in the format `FZ-` + 8 characters.
- **PAG-02** WHEN the card number is `4000000000000002` THEN the system SHALL respond with `402 payment_declined` and SHALL NOT create a reservation.
- **PAG-03** WHEN the card number fails the Luhn check, the expiration date is in the past, or the CVV is not 3 digits THEN the system SHALL respond with `400 invalid_body` and SHALL NOT create a reservation.
- **PAG-04** WHEN the checkout request body includes an amount THEN the system SHALL charge the amount from the stored offer.
- **PAG-05** WHEN a reservation is created THEN the system SHALL persist only the last 4 digits of the card number.
- **PAG-06** WHEN the system emits a response or log entry THEN it SHALL NOT include the full card number or CVV.
- **PAG-07** WHEN the visitor requests `GET /reservations/:id` THEN the system SHALL return the route, dates, total, traveler, and `cardLast4`.

## Security

- **SEG-01** WHEN a POST request arrives without a matching `fz_csrf` cookie and `x-csrf-token` header THEN the system SHALL respond with `403 csrf_failed`.
- **SEG-02** WHEN a POST request reaches the BFF with an `Origin` that differs from the host THEN the system SHALL respond with `403 csrf_failed`.
- **SEG-03** WHEN the BFF path is not on the allowlist or contains `..` THEN the system SHALL respond with `404 not_found`.
- **SEG-04** WHEN `POST /searches` or `POST /reservations` exceeds the per-IP limit THEN the system SHALL respond with `429`.
- **SEG-05** WHEN a page is served THEN the system SHALL send a CSP with a per-request nonce and `frame-ancestors 'none'`.

## Screens

- **UI-01** WHEN the visitor completes a search THEN the system SHALL show results with the airline, times, duration, stops, and price.
- **UI-02** WHEN the source is `catalog` THEN the system SHALL show a notice that the results are for demonstration purposes.
- **UI-03** WHEN the visitor is reviewing the itinerary THEN the system SHALL offer "Back" (to the results) and "Continue" (to checkout).
- **UI-04** WHEN a reservation is created THEN the system SHALL show the reservation ID on the confirmation page.
- **UI-05** WHEN payment is declined THEN the system SHALL keep the visitor at checkout and show the decline message.
- **UI-06** WHEN the visitor advances to the next funnel step (Search, Choose, Continue, or Pay) THEN the system SHALL show a centered full-screen "Loading next step" status for at least 3 seconds.

## Implicit requirements sweep

| Dimension | Handling |
| --- | --- |
| Persistence | Postgres; `MemoryStore` in development and tests |
| Auth | None; CSRF protection for anonymous users |
| Concurrency | Unique `reservation_id`; a collision generates a new code |
| Errors | `{ error: code }` envelope, with no internal message |
| Time | Injected clock `now`; `America/Sao_Paulo` time zone |
| Privacy | PAN and CVV are never persisted |
| Refresh | Review, checkout, and confirmation use `GET` by ID |

## Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | 1 adult, always round-trip |
| A-02 | BRL currency; Duffel offers in another currency retain the currency returned |
| A-03 | Rate limit of 30 searches and 10 reservations per minute per IP |
