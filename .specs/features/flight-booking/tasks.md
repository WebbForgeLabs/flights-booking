# Tasks: flight-booking

**Approved**: 2026-11-30 - user: "Implement the plan as specified, it is attached for your reference."

| Task | Deliverable | Checks |
| --- | --- | --- |
| T1 | Spine Nx, aliases, ESLint, compose | C1 |
| T2 | Baseline security (CSP, BFF, CSRF, rate limiting) | C2, C3, C4 |
| T3 | `libs/domain` and `libs/api-contracts` | C5, C6, C7, C8 |
| T4 | `libs/db` and `libs/payments` | C9, C10 |
| T5 | `apps/api` routes | C11 through C16 |
| T6 | `apps/web` screens | C17 |
| T7 | End-to-end browser tests | C18, C19 |

## Checks

| ID | Criterion | Proof |
| --- | --- | --- |
| C1 | Boundaries and limits | run `npm run lint` \| exit 0 |
| C2 | SEG-05 | run `npm run test:web` \| `security-web` passes |
| C3 | SEG-02, SEG-03 | run `npm run test:web` \| `security-web` passes |
| C4 | SEG-01, SEG-04 | run `npm run test:api` \| `security` passes |
| C5 | BUSCA-02 through BUSCA-04 | run `npm run test:domain` \| `search` passes |
| C6 | PAG-03 | run `npm run test:domain` \| `card` passes |
| C7 | PAG-01 code format | run `npm run test:domain` \| `reservation` passes |
| C8 | BUSCA-05 | run `npm run test:domain` \| `catalog` passes |
| C9 | Migration and persistence | run `npm run test:pg` \| `pg-real` passes |
| C10 | PAG-01, PAG-02 | run `npm run test:domain` and `npm run test:api` |
| C11 | BUSCA-01, BUSCA-06, BUSCA-07 | run `npm run test:api` \| `searches` passes |
| C12 | SEL-01 through SEL-03 | run `npm run test:api` \| `selections` passes |
| C13 | PAG-01, PAG-07 | run `npm run test:api` \| `reservations` passes |
| C14 | PAG-02 | run `npm run test:api` \| `reservations` passes |
| C15 | PAG-04 | run `npm run test:api` \| `reservations` passes |
| C16 | PAG-05, PAG-06 | run `npm run test:api` \| `reservations` passes |
| C17 | UI-01 through UI-05 | run `npm run typecheck` and `npm run build:web` |
| C18 | The funnel generates `FZ-` on approval | run `npm run test:e2e` \| approve → confirmation with `FZ-` |
| C19 | The funnel creates no reservation on decline | run `npm run test:e2e` \| decline → stays at checkout |
