import pg from 'pg';
import { MemoryStore, PgStore } from '@zephyr/db';
import { buildApp } from './app.js';

const port = Number(process.env.API_PORT ?? 3022);
const databaseUrl = process.env.DATABASE_URL?.trim();

const store = databaseUrl
  ? new PgStore(new pg.Pool({ connectionString: databaseUrl }))
  : new MemoryStore();

const app = await buildApp({
  store,
  storeKind: databaseUrl ? 'postgres' : 'memory',
  logger: true,
  trustProxy: process.env.TRUST_PROXY || false,
  clientIpHeader: process.env.CLIENT_IP_HEADER,
});

await app.listen({ port, host: '0.0.0.0' });
