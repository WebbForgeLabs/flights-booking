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

7. The image scan fails on any fixed HIGH or CRITICAL finding. The one exception is `skip-files` for `usr/local/lib/node_modules/npm/node_modules/tar/package.json`: npm 12.2.3 (latest) bundles `tar` 7.5.22, fixes exist only in `tar` 8.x, and `tar` 8.x breaks npm 12. The runtime never unpacks tarballs. Remove the exception once npm ships `tar` >= 8.0.2. Every application dependency stays scanned.

## Consequences

- PRs can fail on `npm audit`, gitleaks, Semgrep, CodeQL, or Trivy until findings are fixed or justified.
- CodeQL runs only when the repository is public (GitHub Advanced Security otherwise).
- The API image scanned by Trivy is the root [`Dockerfile`](../../Dockerfile) used for Railway. It is built in GitHub Actions, not by Railway, and it upgrades Debian packages and the base `node:22` tag at build time, so the same commit can produce different OS packages in the scanned and the released image. A green image check is not proof of the Railway artifact; release sign-off must verify the deployed image.
- Required check names do not by themselves prove a scan ran: the workflow and `static-checks.sh` are editable in the PR they gate. Before adding the names to branch protection, in this order: (1) add `.github/CODEOWNERS` with an owner for `.github/workflows/security.yml`, `scripts/security/`, and the `CODEOWNERS` file itself (for example `/.github/CODEOWNERS @<owner>`), so one approved PR cannot drop the ownership rules; (2) enable "Require review from Code Owners" on `main`. Until both are done the five security jobs stay advisory.
- Once the check names are required, removing or renaming their jobs strands every later PR on a missing result. Recovery path: a repository administrator removes the affected contexts in branch protection (keeping `check` and `web-zephyr`), merges the fix, then re-adds the new names.
- `static-checks.sh` writes scanner reports to a per-run `mktemp -d` directory that is removed on exit and prints the report tail on failure, so concurrent runs do not share evidence.
