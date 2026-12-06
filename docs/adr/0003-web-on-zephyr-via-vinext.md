# ADR-0003: The web app runs on Zephyr Cloud via vinext, and the API stays outside Zephyr

- **Status:** Accepted
- **Date:** 2026-11-30
- **Partially supersedes:** `apps/web` hosting and the Next.js version in [ADR-0002](0002-booking-slice-no-account.md), [01](../../01-monorepo-and-architecture.md), [02](../../02-frontend-architecture.md), [04](../../04-testing-qa-and-ci-devops.md), and [08](../../08-boilerplate-bootstrap-blueprint.md). The blueprint specified "Vercel + Next 15.5.29" for the web app.

## Context

Zephyr Cloud is required for this product. Zephyr's meta-framework documentation lists bundlers (Webpack, Rspack, Rsbuild, Vite, Rolldown, Rollup, Parcel, Re.Pack, Metro), but does not list Next.js. The supported path for Next.js is:

- `vinext` (Cloudflare): reimplements the Next.js API on top of Vite. It does not use `next build`. It supports App Router, RSC, Server Actions, `middleware.ts`, route handlers, and ISR. It targets Next.js 16.x and describes itself as "not yet a drop-in replacement".
- `vite-plugin-vinext-zephyr`: deployment plugin. For SSR, it expects Worker output built with `@cloudflare/vite-plugin` and the `dist/server/index.js` entry point.

An isolated spike outside the repository verified the vinext build and `start`, a route handler, and `middleware.ts` generating a CSP nonce. With the Zephyr plugin, the build completes, but deployment fails without authentication (`ZE10018`) and requires a Git repository with an `origin` remote. An actual deployment has not yet been verified.

## Decision

1. **Web app (`apps/web`)** is hosted on Zephyr Cloud. The build uses `vinext` + `@cloudflare/vite-plugin` + `vite-plugin-vinext-zephyr` (`withZephyr()` after `vinext()`). SSR runs as a Cloudflare Worker.
2. **Target version:** Next.js 16.x, the version vinext implements. `next` is not a runtime dependency; vinext provides the `next/*` declarations and shims. This decision replaces the blueprint's "Next 15.5.29".
3. **API (`apps/api`)** stays on Fastify with Postgres, in Docker, as in the blueprint's ADR-0014/ADR-0022. Zephyr hosts frontends; it does not host Fastify or Postgres. (Assumption: "Zephyr is required" applies to the web app. If it also applies to the API, that requires a new decision.)
4. **No Vercel** for the web app. `apps/web/vercel.json` is dropped from the blueprint.
5. **Middleware, BFF, and CSP** are retained as in the blueprint. The spike confirmed that the nonce generated in `middleware.ts` reaches inline scripts.
6. **No filesystem in the web app.** The Worker has no disk. Search and reservation data live in the API (Postgres or MemoryStore), not in local files.

## Consequences

- The web runtime is Cloudflare Workers. All web server code must work within that runtime (no `fs`, no direct `pg`). The blueprint already prohibits `pg` in `scope:web`.
- Next.js 16 Cache Components and PPR are still incomplete in vinext. The funnel does not depend on them.
- Before any release, the requirements are a Git repository with an `origin` remote, Zephyr login or `ZE_SECRET_TOKEN`, and a verified deployment with a live URL. Until then, this ADR is "verified locally, deployment pending".
- The `vinext` and `vite` versions follow the plugin's compatibility matrix (Vite 8, RSC plugin 0.5.x). Updates go through a PR with a build spike.
