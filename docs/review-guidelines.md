# Checklist de revisão

Ordem por severidade. Um item de severidade alta bloqueia o merge.

## Bloqueante (alta)

- Número de cartão completo ou CVV em código, log, resposta ou banco.
- Preço cobrado vindo do body, e não da oferta gravada no servidor.
- SQL com interpolação de string em vez de `$1, $2`.
- Import proibido por fronteira: `apps/web` importando `pg`, `fastify` ou `libs/payments`; `libs/domain` importando npm.
- Segredo ou token no diff (gitleaks deve pegar, mas confirme).
- Workflow com Action sem SHA, `permissions` amplas ou `ZE_CI_TOKEN` exposto a PR de fork.
- Migration já aplicada alterada.
- ADR aceito editado em vez de superado.

## Importante (média)

- Regra de data usando UTC em vez de `America/Sao_Paulo`.
- Store novo sem atualizar `MemoryStore` e `PgStore` juntos.
- Erro devolvendo `err.message` interno.
- Arquivo acima de 320 linhas ou função acima de 160.
- Teste que foi removido, pulado ou enfraquecido para passar.
- Critério EARS sem teste correspondente.

## Sugestão (baixa)

- Nome de variável ou função pouco claro.
- Duplicação pequena que não justifica extração.
- Comentário que narra o código em vez de explicar motivo (`why:`, `hazard:` ou `invariant:`).

## Para o autor do PR

- Descreva o motivo, a prova e o impacto em tenancy e permissão (aqui: nenhum).
- Resolva os comentários do CodeRabbit com a correção ou com uma justificativa curta.
