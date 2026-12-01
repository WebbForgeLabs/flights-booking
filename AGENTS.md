# AGENTS.md

Carta de contexto para agentes de IA neste repositório. Leia antes de mexer em código.

## O que é

Funil público de compra de passagem: busca, listagem, revisão, checkout com cartão fictício e reservation ID `FZ-XXXXXXXX`. Sem conta e sem tenant (ADR-0002).

## Estrutura

| Caminho | Papel | Regra principal |
| --- | --- | --- |
| `libs/domain` | regras puras (datas, Luhn, código FZ-) | sem npm, sem I/O |
| `libs/api-contracts` | schemas Zod e envelope de erro | só `zod` e domínio |
| `libs/db` | `Store`, `MemoryStore`, `PgStore`, migrations | SQL parametrizado; migrations imutáveis |
| `libs/payments` | porta de pagamento e adaptador fake | PAN e CVV nunca persistem |
| `apps/api` | Fastify, porta 3022 | `app.ts` só compõe |
| `apps/web` | vinext (Next 16 API) na Zephyr, porta 3021 | sem `fs`, sem `pg`; fala só com o BFF |
| `docs/adr` | decisões aceitas | ADR aceito não se edita |

Fronteiras Nx são verificadas pelo ESLint (`@nx/enforce-module-boundaries`). Caps: 320 linhas por arquivo, 160 por função.

## Invariantes

1. O preço cobrado é sempre o da oferta gravada no servidor. O body do checkout nunca define valor.
2. Datas de negócio usam `America/Sao_Paulo`. Nunca uma fatia UTC de `new Date()`.
3. PAN e CVV não aparecem em resposta, log ou banco. Só os 4 últimos dígitos são persistidos.
4. `main` é protegida: mudança entra por PR com squash.
5. Actions fixadas por SHA de 40 caracteres.

## Comandos

```bash
npm ci
npm run lint        # ESLint + fronteiras Nx
npm run typecheck   # tsc da API e do web
npm run build:web  # vinext build com withZephyr()
npm run test:domain | test:api | test:web
```

Deploy do web: Zephyr Cloud via CI com `ZE_CI_TOKEN` (ADR-0003, ADR-0004).

## Onde está a prova

- Spec EARS: `.specs/features/reserva-voo/spec.md`
- Tarefas e checks: `.specs/features/reserva-voo/tasks.md`
- Decisões: `docs/adr/`
