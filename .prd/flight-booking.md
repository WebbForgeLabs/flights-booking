# PRD: Flight booking (public funnel)

## Problem

An anonymous visitor needs to search for flights, choose one, review the itinerary, pay with a fake card, and receive a reservation ID `FZ-XXXXXXXX`, without an account or a required API key.

## Proposed approach

A five-screen funnel with no account or tenant that runs locally without any API key.

## User

An anonymous visitor booking round-trip travel for 1 adult, with an English interface and prices in BRL.

## In scope

- Search by origin, destination, departure date, and return date
- Offer results, itinerary review, checkout with a fake card, and confirmation with `FZ-XXXXXXXX`
- Flight source: the local catalog by default; Duffel in sandbox mode with a test `DUFFEL_API_TOKEN`

## Out of scope

Login, RBAC, tenancy, real payments, email, ticketing, baggage, seats, multiple passengers, one-way trips, deployment.

## Success criteria

- Complete the funnel in the browser and see a valid `FZ-` code
- A declined card does not create a reservation
- The price charged is always the price of the offer stored on the server
- PAN and CVV are never persisted and never appear in responses or logs
