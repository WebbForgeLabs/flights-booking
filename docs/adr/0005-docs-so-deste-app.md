# ADR-0005: A documentação viva é só deste app

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [ADR-0001](0001-blueprint-origin.md)

## Context

O [ADR-0001](0001-blueprint-origin.md) gravou neste repositório um blueprint comparativo (`README.md` e docs `01`–`08`) baseado em dois monorepos de origem. O produto real daqui é o funil público de reserva ([ADR-0002](0002-fatia-reserva-sem-conta.md)). Manter a enciclopédia cross-project como documentação viva confunde agentes e revisores.

## Decision

1. Este repositório é o funil de voos. Não é template para outros SaaS.
2. Os arquivos `01`–`08` e o README comparativo saem do repositório.
3. Contexto vivo: [AGENTS.md](../../AGENTS.md), [docs/review-guidelines.md](../review-guidelines.md) e ADRs a partir de 0002.
4. Links quebrados em ADRs 0003 e 0004 para os docs removidos ficam como estão; ADRs aceitos não são editados.

## Consequences

- [ADR-0001](0001-blueprint-origin.md) permanece como registro histórico da origem e dos nomes dos dois projetos fonte.
- Fora desse ADR histórico, a documentação não cita esses projetos nem o boilerplate comparativo.
