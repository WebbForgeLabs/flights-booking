# Branch protection on `main`

Operational checklist for [ADR-0004](adr/0004-delivery-via-pr-and-zephyr-ci.md). This file is mutable; the accepted ADR is not.

## Required settings

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Required status checks | `check`, `web-zephyr` (strict: branch up to date) |
| Enforce for admins | yes |
| Direct push | blocked |
| Force push / delete branch | blocked |
| Merge method | squash only (merge commit and rebase off) |
| Delete head branch on merge | yes |

## Apply / verify

GitHub UI: Settings → Branches → Branch protection rule for `main`.

API verification (admin token):

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/WebbForgeLabs/flights-booking/branches/main/protection \
  | jq '{checks: .required_status_checks.contexts, strict: .required_status_checks.strict, enforce_admins: .enforce_admins.enabled, force: .allow_force_pushes.enabled}'
```

## CI note

Required checks are reported by `.github/workflows/ci.yml` on `push` to any branch (and on `pull_request` / `workflow_dispatch`). Feature-branch pushes are what satisfy protection when opening a PR.

The `check` job runs lint, typecheck, `test:domain`, `test:api`, `test:web`, and Playwright e2e. The `web-zephyr` job builds and deploys the web Worker.

## Evidence (2026-12-02)

Applied via GitHub API by `skyzito` (admin). GET protection returned 200 with contexts `check` and `web-zephyr`, `strict: true`, `enforce_admins: true`, force push and deletions disabled. Repo merge methods: squash only.
