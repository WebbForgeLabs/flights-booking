import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { MemoryStore, type Store } from '@zephyr/db';
import { FakePaymentAdapter, type PaymentPort } from '@zephyr/payments';
import { createFlightProvider } from './flights/duffel-provider.js';
import type { FlightProvider } from './flights/provider.js';
import { clientIp } from './lib/client-ip.js';
import type { AppDeps } from './lib/context.js';
import { ensureCsrfCookie } from './lib/cookies.js';
import { createCsrfHook } from './lib/csrf.js';
import { badJsonError, installErrorHandling } from './lib/errors.js';
import {
  DEFAULT_RATE_LIMITS,
  type RateLimitBudgets,
} from './lib/rate-limits.js';
import { searchesRoutes } from './routes/searches.js';
import { reservationsRoutes } from './routes/reservations.js';
import { selectionsRoutes } from './routes/selections.js';

export type AppOpts = {
  store?: Store;
  storeKind?: 'memory' | 'postgres';
  payments?: PaymentPort;
  flights?: FlightProvider;
  now?: () => Date;
  rateLimits?: Partial<RateLimitBudgets>;
  trustProxy?: string | boolean;
  clientIpHeader?: string;
  logger?: boolean | object;
};

/** Composition root only — plugins, hooks, health, route modules. */
export async function buildApp(opts: AppOpts = {}): Promise<FastifyInstance> {
  const store = opts.store ?? new MemoryStore();
  const storeKind = opts.storeKind ?? 'memory';
  const deps: AppDeps = {
    store,
    storeKind,
    payments: opts.payments ?? new FakePaymentAdapter(),
    flights: opts.flights ?? createFlightProvider(),
    now: opts.now ?? (() => new Date()),
  };
  const budgets: RateLimitBudgets = { ...DEFAULT_RATE_LIMITS, ...opts.rateLimits };

  const app = Fastify({
    logger: opts.logger ?? false,
    bodyLimit: 1 * 1024 * 1024,
    trustProxy: opts.trustProxy || false,
  });
  app.decorate('clientIpHeader', opts.clientIpHeader?.trim().toLowerCase() || undefined);
  app.decorate('rateLimitBudgets', budgets);

  app.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_req, body, done) => {
    const raw = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
    try {
      done(null, raw.length ? JSON.parse(raw) : {});
    } catch (err) {
      done(badJsonError(err), undefined);
    }
  });

  installErrorHandling(app);
  app.addHook('onRequest', createCsrfHook());
  await app.register(rateLimit, {
    global: false,
    keyGenerator: clientIp,
    errorResponseBuilder: () => ({ statusCode: 429, error: 'rate_limited' }),
  });
  app.addHook('onRequest', async (req, reply) => {
    ensureCsrfCookie(req, reply);
  });
  app.addHook('onSend', async (_req, reply) => {
    reply.header('x-content-type-options', 'nosniff');
  });

  const checkHealth = async (_req: FastifyRequest, reply: FastifyReply) => {
    const ok = await store.ping().catch(() => false);
    if (!ok) return reply.code(503).send({ ok: false, store: storeKind });
    return reply.send({ ok: true, store: storeKind });
  };
  app.get('/health', checkHealth);
  app.get('/health/ready', checkHealth);

  await searchesRoutes(app, deps);
  await selectionsRoutes(app, deps);
  await reservationsRoutes(app, deps);
  return app;
}

declare module 'fastify' {
  interface FastifyInstance {
    rateLimitBudgets?: RateLimitBudgets;
  }
}
