# ADR-0002: A primeira fatia de produto é o funil de reserva, sem conta e sem tenant

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

O [ADR-0001](0001-blueprint-origin.md) deixou a tenancy e as decisões de produto para o repositório do produto. A primeira fatia deste repositório é um funil público de compra de passagem: busca, listagem, revisão, checkout fictício e reservation ID. Esse fluxo não tem usuário autenticado.

## Decision

- Sem sessão, login, RBAC ou tenant nesta fatia. Os controles de transporte do blueprint (nonce CSP, BFF com allowlist, CSRF double-submit, rate limit, logger sem corpo) continuam valendo, em versão anônima.
- O `BillingPort` do blueprint é de assinatura de SaaS. A cobrança de passagem usa uma porta nova, `libs/payments`, com apenas um adaptador fake, no mesmo desenho do ADR-0012 do blueprint.
- Fonte dos voos: catálogo local; com `DUFFEL_API_TOKEN` de teste, Duffel em sandbox. Expedia Rapid exige parceria e o self-service da Amadeus foi desligado em 17 de julho de 2026.
- Os scripts Python do `tlc-spec-driven` não estão neste repositório. A spec em `.specs/features/reserva-voo/` segue o formato EARS do doc 06, e a citação de aprovação é a frase real do usuário.

## Consequences

- Quando houver conta, o tenant e o RBAC entram em ADR novo; as tabelas desta fatia ganham a coluna de dono por migration numerada nova.
- O adaptador fake de pagamento não serve a produção; trocar por um provedor real exige adaptador novo, sem mudar rotas.
