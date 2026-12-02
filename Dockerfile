# API image for Railway (Fastify + Postgres). Web stays on Zephyr.
FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.base.json ./
COPY apps/api ./apps/api
COPY libs ./libs
COPY scripts ./scripts

ENV NODE_ENV=production
EXPOSE 3022

CMD ["npm", "run", "api:start"]
