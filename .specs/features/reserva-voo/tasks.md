# Tasks: reserva-voo

**Approved**: 2026-11-30 - user: "Implement the plan as specified, it is attached for your reference."

| Task | Entrega | Checks |
| --- | --- | --- |
| T1 | Spine Nx, aliases, ESLint, compose | C1 |
| T2 | Segurança base (CSP, BFF, CSRF, rate limit) | C2, C3, C4 |
| T3 | `libs/domain` e `libs/api-contracts` | C5, C6, C7, C8 |
| T4 | `libs/db` e `libs/payments` | C9, C10 |
| T5 | `apps/api` rotas | C11 a C16 |
| T6 | `apps/web` telas | C17 |
| T7 | Browser end to end | C18, C19 |

## Checks

| ID | Critério | Proof |
| --- | --- | --- |
| C1 | Fronteiras e caps | run `npm run lint` \| exit 0 |
| C2 | SEG-05 | run `npm run test:web` \| `security-web` passa |
| C3 | SEG-02, SEG-03 | run `npm run test:web` \| `security-web` passa |
| C4 | SEG-01, SEG-04 | run `npm run test:api` \| `seguranca` passa |
| C5 | BUSCA-02 a BUSCA-04 | run `npm run test:domain` \| `busca` passa |
| C6 | PAG-03 | run `npm run test:domain` \| `cartao` passa |
| C7 | PAG-01 formato do código | run `npm run test:domain` \| `reserva` passa |
| C8 | BUSCA-05 | run `npm run test:domain` \| `catalogo` passa |
| C9 | Migration e persistência | run `npm run test:pg` \| `pg-real` passa |
| C10 | PAG-01, PAG-02 | run `npm run test:domain` e `npm run test:api` |
| C11 | BUSCA-01, BUSCA-06, BUSCA-07 | run `npm run test:api` \| `buscas` passa |
| C12 | SEL-01 a SEL-03 | run `npm run test:api` \| `selecoes` passa |
| C13 | PAG-01, PAG-07 | run `npm run test:api` \| `reservas` passa |
| C14 | PAG-02 | run `npm run test:api` \| `reservas` passa |
| C15 | PAG-04 | run `npm run test:api` \| `reservas` passa |
| C16 | PAG-05, PAG-06 | run `npm run test:api` \| `reservas` passa |
| C17 | UI-01 a UI-05 | run `npm run typecheck` e `npm run build:web` |
| C18 | Funil aprovado gera `FZ-` | run `npm run test:api` \| `funil-e2e` approve → `FZ-` (Playwright headless fica para PR posterior) |
| C19 | Funil recusado não cria reserva | run `npm run test:api` \| `funil-e2e` decline → `402` e `GET` 404 |
