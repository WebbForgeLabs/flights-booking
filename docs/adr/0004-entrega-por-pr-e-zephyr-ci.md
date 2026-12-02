# ADR-0004: Entrega por PR com CI, revisão CodeRabbit e deploy da Zephyr pelo CI

- **Status:** Accepted
- **Date:** 2026-11-30
- **Relates to:** [ADR-0003](0003-web-em-zephyr-via-vinext.md) (hospedagem do web) e [ADR-0023 do blueprint](../../01-monorepo-and-architecture.md) (main protegida, squash).

## Context

O repositório é `WebbForgeLabs/flights-booking`, público e sem histórico antes do baseline. O web é publicado na Zephyr Cloud. A Zephyr gera um snapshot imutável por build e só muda a produção quando uma tag é movida. Sem CI, cada build vira um deploy manual.

## Decision

1. `main` é protegida. Mudança entra por PR com squash merge. Nenhum push direto.
2. Checks obrigatórios: `check` (lint e typecheck) e `web-zephyr` (build do web com deploy de preview). O job `web-zephyr` não roda em PR de fork, porque fork não recebe secret.
3. O deploy usa o **CI token** da Zephyr (`ZE_CI_TOKEN`, secret `ZEPHYR_CI_TOKEN`), que é o método recomendado pela doc. `ZE_SECRET_TOKEN` e `ZE_SERVER_TOKEN` ficam de fora. `ZE_FAIL_BUILD=true` faz uma falha de autenticação ou upload derrubar o job, em vez de só ser logada.
4. Cada preview vem de um PR. Promover uma versão para produção é ação manual na Zephyr, nunca automática a partir do merge.
5. O CodeRabbit revisa todo PR contra `.coderabbit.yaml` e contra [AGENTS.md](../../AGENTS.md) e [docs/review-guidelines.md](../review-guidelines.md). Comentário precisa de resposta antes do merge.
6. Actions fixadas por SHA de 40 caracteres. `permissions: contents: read` no workflow.

## Consequences

- O primeiro build de cada PR depende do secret `ZEPHYR_CI_TOKEN`. Sem o secret, o job `web-zephyr` falha com erro de autenticação.
- A atribuição do deploy usa a conta GitHub do ator. Cada colaborador que dispara deploy precisa ligar a conta GitHub em Git Providers na Zephyr.
- `security.yml` (gitleaks, CodeQL, Semgrep, Trivy) e `deploy.yml` do blueprint ficam para um PR posterior.
- A verificação do deploy (URL de preview) fica registrada nesta ADR, no branch do PR que a introduz; ADR-0003 aceita não é editada.

## Verification (PR #1)

- Run: https://github.com/WebbForgeLabs/flights-booking/actions/runs/46920977578
- Jobs: `check` success; `web-zephyr` success (head `010c746`).
- Preview Zephyr: https://di-go-bolina-96-flights-zephyr-flights-booking-we-c9a70c043-ze.zephyrcloud.app/
- Snapshot log: `flights-zephyr.flights-booking.webbforgelabs#96`, ator `di_go_bolina`.
