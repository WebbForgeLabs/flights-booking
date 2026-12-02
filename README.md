# Flights Zephyr

Funil público de compra de passagem: busca, listagem, revisão, checkout com cartão fictício e reservation ID `FZ-XXXXXXXX`. Sem conta e sem tenant ([ADR-0002](docs/adr/0002-fatia-reserva-sem-conta.md)).

## Portas locais

| Serviço | Porta |
| --- | --- |
| Web (`apps/web`) | 3021 |
| API (`apps/api`) | 3022 |

## Comandos

```bash
npm ci
npm run lint        # ESLint + fronteiras Nx
npm run typecheck   # tsc da API e do web
npm run build:web   # vinext build com withZephyr()
npm run test:domain | test:api | test:web
```

Deploy do web: Zephyr Cloud via CI com `ZE_CI_TOKEN` ([ADR-0003](docs/adr/0003-web-em-zephyr-via-vinext.md), [ADR-0004](docs/adr/0004-entrega-por-pr-e-zephyr-ci.md)).

## Onde está o contexto

- Carta para agentes: [AGENTS.md](AGENTS.md)
- Decisões: [docs/adr/](docs/adr/)
- Spec e tarefas: [.specs/features/reserva-voo/](.specs/features/reserva-voo/)
