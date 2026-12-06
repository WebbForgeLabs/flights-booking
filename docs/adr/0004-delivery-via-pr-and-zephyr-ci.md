# ADR-0004: Delivery through PRs with CI, CodeRabbit review, and Zephyr deployment from CI

- **Status:** Accepted
- **Date:** 2026-11-30
- **Relates to:** [ADR-0003](0003-web-on-zephyr-via-vinext.md) (web hosting) and [the blueprint's ADR-0023](../../01-monorepo-and-architecture.md) (protected main, squash merge).

## Context

The repository is `WebbForgeLabs/flights-booking`, public and with no history before the baseline. The web app is published on Zephyr Cloud. Zephyr creates an immutable snapshot for each build and changes production only when a tag is moved. Without CI, every build must be deployed manually.

## Decision

1. `main` is protected. Changes go through PRs and are squash-merged. No direct pushes.
2. Required checks: `check` (lint and typecheck) and `web-zephyr` (web build with preview deployment). The `web-zephyr` job does not run on PRs from forks because forks do not receive the secret.
3. Deployment uses Zephyr's **CI token** (`ZE_CI_TOKEN`, secret `ZEPHYR_CI_TOKEN`), the method recommended in the documentation. `ZE_SECRET_TOKEN` and `ZE_SERVER_TOKEN` are not used. `ZE_FAIL_BUILD=true` makes an authentication or upload failure fail the job instead of merely logging it.
4. Each preview comes from a PR. Promoting a version to production is a manual action in Zephyr and never happens automatically on merge.
5. CodeRabbit reviews every PR against `.coderabbit.yaml`, [AGENTS.md](../../AGENTS.md), and [docs/review-guidelines.md](../review-guidelines.md). Comments must be answered before merging.
6. Actions are pinned to 40-character SHAs. The workflow uses `permissions: contents: read`.

## Consequences

- The first build of each PR depends on the `ZEPHYR_CI_TOKEN` secret. Without it, the `web-zephyr` job fails with an authentication error.
- Deployment is attributed to the actor's GitHub account. Each contributor who triggers a deployment must connect their GitHub account under Git Providers in Zephyr.
- The blueprint's `security.yml` (gitleaks, CodeQL, Semgrep, Trivy) and `deploy.yml` are deferred to a later PR.
- Deployment verification (the preview URL) is recorded in this ADR on the branch of the PR that introduces it; the accepted ADR-0003 is not edited.

## Verification (PR #1)

- Run: https://github.com/WebbForgeLabs/flights-booking/actions/runs/46920977578
- Jobs: `check` success; `web-zephyr` success (head `010c746`).
- Zephyr preview: https://di-go-bolina-96-flights-zephyr-flights-booking-we-c9a70c043-ze.zephyrcloud.app/
- Snapshot log: `flights-zephyr.flights-booking.webbforgelabs#96`, actor `di_go_bolina`.
