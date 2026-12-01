# Contexto: reserva-voo

## Decisões de produto (já tomadas)

| ID | Decisão | Origem |
| --- | --- | --- |
| AD-001 | Funil público, sem conta e sem tenant | Pedido original do usuário; ADR-0002 |
| AD-002 | Idioma pt-BR, moeda BRL, 1 adulto, ida e volta | Pedido original; premissa do plano |
| AD-003 | Voos: catálogo local por padrão, Duffel teste se houver `DUFFEL_API_TOKEN` | Expedia Rapid exige parceria; Amadeus Self-Service foi desligado em 2026-07-17 |
| AD-004 | Pagamento só fictício, atrás de `libs/payments` | Pedido original ("dados fictícios") |
| AD-005 | Cartão `4242424242424242` aprova, `4000000000000002` recusa | Plano aprovado |
| AD-006 | O preço vem da oferta gravada no servidor, nunca do body | Invariante de segurança do blueprint |
| AD-007 | Web hospedado na Zephyr Cloud via vinext (Next 16 API surface); API fora da Zephyr | Zephyr obrigatória para este app; ADR-0003 |

## Restrições do blueprint

- Fronteiras Nx: `apps/web` só importa `scope:shared`; `libs/domain` sem npm; `libs/api-contracts` só `zod`
- Caps ESLint 320 linhas por arquivo e 160 por função
- Regras que mudam o que o usuário vê vivem em `libs/domain` ou `apps/api`
- Datas de negócio em `America/Sao_Paulo`, nunca fatia UTC
- SQL parametrizado, tabelas relacionais, sem JSONB

## Fora de escopo

Ver `.prd/reserva-voo.md`.
