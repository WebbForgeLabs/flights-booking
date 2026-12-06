# ADR-0006: Product UI and living docs are English

- **Status:** Accepted
- **Date:** 2026-12-03
- **Related:** [ADR-0005](0005-docs-for-this-app-only.md)

## Context

The funnel UI, agent docs, specs, and ADRs were written in Portuguese. The team standard is English for product copy and living documentation. ADR-0005 (and AGENTS) said accepted ADRs must not be edited; that blocked language-only alignment.

## Decision

1. Product UI strings and living docs (README, AGENTS, `docs/**`, `.specs/**`, `.prd/**`, PR template, review guidelines) are **English**.
2. **Language-only** edits to previously accepted ADRs are allowed so historical ADRs remain readable in English without changing their technical decisions.
3. ~~HTTP path segments and code/JSON identifiers stay Portuguese~~ — superseded by [ADR-0007](0007-english-code-and-wire.md).
4. ~~Portuguese filenames may remain~~ — superseded by [ADR-0007](0007-english-code-and-wire.md).

## Consequences

- Translating ADR bodies for language does not require a superseding ADR for each decision.
- New UI and docs ship in English by default.
- E2E assertions track English labels.
- Wire vocabulary and filenames: see [ADR-0007](0007-english-code-and-wire.md).
