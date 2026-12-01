# Design: reserva-voo

## Camadas

```mermaid
flowchart LR
  Browser --> Web[apps/web]
  Web --> Bff[BFF /api]
  Bff --> Api[apps/api]
  Api --> Contracts[libs/api-contracts]
  Api --> Domain[libs/domain]
  Api --> Db[libs/db]
  Api --> Pay[libs/payments]
  Db --> Pg[(Postgres 16)]
```

## Projetos Nx

| Projeto | Tags | Conteúdo |
| --- | --- | --- |
| `domain` | `type:domain`, `scope:shared` | datas, Luhn, validade, reservation ID, ofertas de catálogo |
| `api-contracts` | `type:contract`, `scope:shared` | schemas Zod e códigos de erro |
| `db` | `type:infra`, `scope:api` | `Store`, `MemoryStore`, `PgStore`, migrations |
| `payments` | `type:infra`, `scope:api` | `PaymentPort`, `FakePaymentAdapter` |
| `api` | `type:app`, `scope:api` | Fastify, rotas, provedor Duffel |
| `web` | `type:app`, `scope:web` | Next.js App Router via vinext + Zephyr (ADR-0003), BFF, telas |

## API (Fastify, porta 3022)

| Método e caminho | Efeito |
| --- | --- |
| `POST /buscas` | valida, gera ofertas (Duffel ou catálogo), grava, devolve `{ id, fonte, ofertas }` |
| `GET /buscas/:id` | idem, lido do store |
| `POST /selecoes` | `{ ofertaId }` cria seleção |
| `GET /selecoes/:id` | oferta completa com trechos e voos |
| `POST /reservas` | `{ selecaoId, viajante, cartao }` cobra via `PaymentPort` e cria reserva |
| `GET /reservas/:id` | reserva por `FZ-` |
| `GET /health`, `GET /health/ready` | liveness e ping no store |

`app.ts` só compõe: relógio, store, pagamento, provedor de voos, CSRF, rate limit, handlers de erro e registro de rotas.

## CSRF anônimo

Primeira requisição sem cookie recebe `Set-Cookie: fz_csrf=<token>` (legível, `SameSite=Lax`). POST compara `cookie.fz_csrf` com `x-csrf-token` via `timingSafeEqual`. O BFF repassa `cookie` e `x-csrf-token` e reescreve `Set-Cookie` removendo `Domain`.

## Dados

Migration `001_busca_oferta_reserva.sql`: `buscas`, `ofertas`, `trechos`, `voos`, `selecoes`, `reservas`, todas relacionais, com `CHECK` em preço, sentido e formato do código.

## Web (vinext, Next.js 16 API surface, porta 3021, deploy Zephyr)

Build: `vite.config.ts` com `vinext()`, `cloudflare()` e `withZephyr()` nessa ordem; `wrangler.jsonc` aponta para `vinext/server/app-router-entry`. Sem `next.config.js` de build. O web não tem filesystem em runtime: buscas e reservas vêm da API.

`app/page.tsx`, `app/voos`, `app/revisao/[selecaoId]`, `app/checkout/[selecaoId]`, `app/reservas/[id]`: páginas finas que renderizam componentes em `features/reserva/`. `lib/api.ts` envia `x-csrf-token` lido do cookie.

## Provedor de voos

`FlightProvider.buscar(busca) => Promise<{ fonte, ofertas }>`. `DuffelProvider` chama `POST /air/offer_requests` com `return_offers=true`, timeout de 15 s. `CatalogoProvider` é determinístico a partir de origem, destino e datas. Qualquer erro do Duffel cai no catálogo.
