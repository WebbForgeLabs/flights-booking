# Review checklist

Items are ordered by severity. A high-severity issue blocks merging.

## Blocking (high)

- Full card number or CVV in code, logs, responses, or the database.
- Price charged comes from the request body instead of the offer stored on the server.
- SQL uses string interpolation instead of `$1, $2`.
- Import violates module boundaries: `apps/web` imports `pg`, `fastify`, or `libs/payments`; `libs/domain` imports an npm package.
- Secret or token in the diff (gitleaks should catch it, but verify).
- Workflow with an Action not pinned to a SHA, broad `permissions`, or `ZE_CI_TOKEN` exposed to a PR from a fork.
- An already-applied migration is modified.
- A technical decision in an accepted ADR is changed without a superseding ADR. Language-only edits are allowed under [ADR-0006](adr/0006-english-language.md).

## Important (medium)

- Date rule uses UTC instead of `America/Sao_Paulo`.
- New store functionality does not update `MemoryStore` and `PgStore` together.
- Error response exposes internal `err.message`.
- File exceeds 320 lines or function exceeds 160 lines.
- A test is removed, skipped, or weakened to make it pass.
- EARS criterion has no corresponding test.

## Suggestion (low)

- Unclear variable or function name.
- Minor duplication that does not justify extracting shared code.
- Comment describes what the code does instead of explaining why (`why:`, `hazard:`, or `invariant:`).

## For the PR author

- Describe the reason, the evidence, and the impact on tenancy and permissions (none here).
- Address CodeRabbit comments with a fix or a brief explanation.
