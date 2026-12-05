# ADR-0008: Enable blueprint security CI

- **Status:** Accepted
- **Date:** 2026-12-04
- **Supersedes:** [ADR-0004](0004-delivery-via-pr-and-zephyr-ci.md) consequence that deferred `security.yml` (gitleaks, CodeQL, Semgrep, Trivy)
- **Related:** [ADR-0001](0001-blueprint-origin.md) (`gestao-veiculos` as hardened reference), [ADR-0002](0002-booking-slice-no-account.md) (no tenant)

## Context

ADR-0004 shipped only `ci.yml` (`check`, `web-zephyr`) and deferred the blueprint `security.yml` and `deploy.yml` to a later PR. The funnel now needs the same class of OWASP-oriented Actions that `gestao-veiculos` runs, without adopting deploy automation or a cross-tenant staging sweep (there is no tenant).

## Decision

1. Add [`.github/workflows/security.yml`](../../.github/workflows/security.yml) with these jobs (display names are what branch protection should require after the first green run):

   | Job id | Check name |
   | --- | --- |
   | `static` | `Static checks (A02, A03, A05, A09)` |
   | `secrets` | `Secret scan, full history (A04)` |
   | `sast` | `Semgrep OWASP rules (A05, A06)` |
   | `codeql` | `CodeQL (A05, A10)` (public repos only) |
   | `image` | `Container image scan (A02, A03)` |

2. Repo static rules live in [`scripts/security/static-checks.sh`](../../scripts/security/static-checks.sh) so CI does not depend on a Cursor skill path.
3. Omit the gestao-veiculos `staging-sweep` job (anonymous funnel, no tenant).
4. Keep `deploy.yml` deferred.
5. Keep the Cursor skill `security-release-verification` as manual / live release sign-off alongside CI.
6. Do **not** add these jobs to required checks until they have a green run on a PR; then require the check names in the table above on `main`.

## Consequences

- PRs can fail on `npm audit`, gitleaks, Semgrep, CodeQL, or Trivy until findings are fixed or justified.
- CodeQL runs only when the repository is public (GitHub Advanced Security otherwise).
- The API image scanned by Trivy is the root [`Dockerfile`](../../Dockerfile) used for Railway.
