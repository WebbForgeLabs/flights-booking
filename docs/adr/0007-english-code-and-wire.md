# ADR-0007: English filenames, code identifiers, and API wire

- **Status:** Accepted
- **Date:** 2026-12-03
- **Supersedes:** [ADR-0006](0006-english-language.md) decisions 3 and 4 (wire vocabulary and Portuguese filenames)
- **Related:** [ADR-0006](0006-english-language.md) (UI and living docs remain English)

## Context

ADR-0006 made product UI and living docs English, but kept Portuguese HTTP path segments, JSON/TypeScript identifiers, and historical filenames as stable contracts. The team now wants the codebase and wire vocabulary in English as well, while the already-applied Postgres migration stays Portuguese.

## Decision

1. Filenames, TypeScript identifiers, Next.js routes, HTTP path segments, JSON fields, and machine error codes are **English**.
2. Postgres table and column names from the applied migration `001_busca_oferta_reserva.sql` stay Portuguese until a later ADR adds a rename migration. The store layer maps English domain fields to those SQL names.
3. ADR and spec path filenames are English; update links when renaming.

## Consequences

- Web and API must deploy together (hard cutover; no dual Portuguese routes).
- A future ADR is required before renaming physical DB identifiers.
