# ADR-0003: O web roda na Zephyr Cloud via vinext, e a API continua fora da Zephyr

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes (parcial):** hospedagem do `apps/web` e versão do Next.js em [ADR-0002](0002-fatia-reserva-sem-conta.md), [01](../../01-monorepo-and-architecture.md), [02](../../02-frontend-architecture.md), [04](../../04-testing-qa-and-ci-devops.md) e [08](../../08-boilerplate-bootstrap-blueprint.md). O blueprint dizia "Vercel + Next 15.5.29" para o web.

## Context

A Zephyr Cloud é obrigatória para este produto. A documentação de meta-frameworks da Zephyr lista bundlers (Webpack, Rspack, Rsbuild, Vite, Rolldown, Rollup, Parcel, Re.Pack, Metro) e não lista Next.js. O caminho suportado para Next.js é:

- `vinext` (Cloudflare): reimplementa a API do Next.js sobre Vite. Não usa `next build`. Suporta App Router, RSC, Server Actions, `middleware.ts`, route handlers e ISR. Mira o Next.js 16.x e declara "not yet a drop-in replacement".
- `vite-plugin-vinext-zephyr`: plugin de deploy. Para SSR ele espera o output de Worker, com `@cloudflare/vite-plugin` e entrypoint `dist/server/index.js`.

Verificado em spike isolado (fora do repositório): build e `start` com vinext, route handler e `middleware.ts` gerando nonce de CSP funcionaram. Com o plugin da Zephyr, o build termina, mas o deploy falha sem autenticação (`ZE10018`) e exige um repositório git com remote `origin`. O deploy real ainda não foi verificado.

## Decision

1. **Web (`apps/web`)** é hospedado na Zephyr Cloud. O build usa `vinext` + `@cloudflare/vite-plugin` + `vite-plugin-vinext-zephyr` (`withZephyr()` depois de `vinext()`). O SSR roda como Cloudflare Worker.
2. **Versão alvo:** Next.js 16.x, a versão que o vinext implementa. O `next` não é dependência de runtime; o vinext fornece as declarações e os shims de `next/*`. Esta decisão substitui o "Next 15.5.29" do blueprint.
3. **API (`apps/api`)** continua em Fastify com Postgres, em Docker, como no ADR-0014/ADR-0022 do blueprint. A Zephyr hospeda frontends; não hospeda Fastify nem Postgres. (Premissa: "Zephyr obrigatória" vale para o web. Se valer também para a API, é decisão nova.)
4. **Sem Vercel** para o web. `apps/web/vercel.json` sai do blueprint.
5. **Middleware, BFF e CSP** são mantidos como no blueprint. Confirmado no spike que o nonce gerado em `middleware.ts` chega aos scripts inline.
6. **Sem filesystem no web.** O Worker não tem disco. Dados de busca e reserva ficam na API (Postgres ou MemoryStore), não em arquivo local.

## Consequences

- O runtime do web é Cloudflare Workers. Qualquer código de servidor do web precisa caber nesse runtime (sem `fs`, sem `pg` direto). O blueprint já proíbe `pg` no `scope:web`.
- Cache Components e PPR do Next.js 16 ainda são incompletos no vinext. O funil não depende deles.
- Antes de qualquer release, é preciso: git com remote `origin`, login ou `ZE_SECRET_TOKEN` da Zephyr, e um deploy real verificado com URL viva. Até lá, este ADR está "verificado localmente, deploy pendente".
- Versões de `vinext` e `vite` seguem a matriz do plugin (Vite 8, plugin RSC 0.5.x). Atualizações passam por PR com o spike de build.
