# API image for Railway (Fastify + Postgres). Web stays on Zephyr.
FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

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
