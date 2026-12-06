# API image for Railway (Fastify + Postgres). Web stays on Zephyr.
FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
# why: production image must not ship vitest/playwright/etc.; also cuts Trivy HIGH/CRITICAL noise from devDeps.
# why: the npm bundled in node:22 ships vulnerable internals (tar, cross-spawn, pacote, ...) that Trivy flags; Railway still needs npm for `npm run migrate`, so pin a patched npm instead of removing it.
# hazard: npm 12.2.3 still bundles tar 7.5.22 (HIGH CVEs fixed only in tar 8.x, which breaks npm 12 and cannot be deleted without breaking `npm run`); the runtime never unpacks tarballs, so security.yml skips only that manifest.
RUN npm install -g npm@12.2.3 \
  && npm ci --omit=dev \
  && apt-get update \
  && apt-get upgrade -y --no-install-recommends \
  && rm -rf /var/lib/apt/lists/*

COPY tsconfig.base.json ./
COPY apps/api ./apps/api
COPY libs ./libs
COPY scripts ./scripts

# hazard: running the API as root in the container expands blast radius if the process is compromised.
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
EXPOSE 3022

CMD ["npm", "run", "api:start"]
