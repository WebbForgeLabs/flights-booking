# ADR-0005: Living documentation covers only this app

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [ADR-0001](0001-blueprint-origin.md)

## Context

[ADR-0001](0001-blueprint-origin.md) recorded a comparative blueprint in this repository (`README.md` and docs `01`–`08`) based on two source monorepos. The actual product here is the public booking funnel ([ADR-0002](0002-booking-slice-no-account.md)). Keeping the cross-project reference as living documentation confuses agents and reviewers.

## Decision

1. This repository is for the flight booking funnel. It is not a template for other SaaS products.
2. Files `01`–`08` and the comparative README are removed from the repository.
3. Living context: [AGENTS.md](../../AGENTS.md), [docs/review-guidelines.md](../review-guidelines.md), and ADRs starting with 0002.
4. Broken links in ADRs 0003 and 0004 to the removed docs stay as they are; accepted ADRs are not edited.

## Consequences

- [ADR-0001](0001-blueprint-origin.md) remains as a historical record of the origin and the names of the two source projects.
- Outside that historical ADR, the documentation does not reference those projects or the comparative boilerplate.
