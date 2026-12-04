import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { SearchBodySchema } from '@zephyr/api-contracts';
import { validateSearchDates } from '@zephyr/domain';
import type { AppDeps } from '../lib/context.js';
import { publicOffer } from '../lib/map-offer.js';
import { buildRateLimits, DEFAULT_RATE_LIMITS } from '../lib/rate-limits.js';

export async function searchesRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  const limits = buildRateLimits(app.rateLimitBudgets ?? DEFAULT_RATE_LIMITS);

  app.post('/searches', limits.searches, async (req, reply) => {
    const parsed = SearchBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const body = parsed.data;
    const issue = validateSearchDates({ ...body, now: deps.now() });
    if (issue) return reply.code(400).send({ error: issue });

    const result = await deps.flights.search(body);
    // why: catalog/duffel offer ids are not globally unique; ofertas.id is a PK.
    const search = await deps.store.createSearch({
      id: randomUUID(),
      origin: body.origin,
      destination: body.destination,
      departureDate: body.departureDate,
      returnDate: body.returnDate,
      source: result.source,
      offers: result.offers.map((o) => ({
        id: randomUUID(),
        priceCents: o.priceCents,
        segments: o.segments,
      })),
    });

    return {
      id: search.id,
      source: search.source,
      offers: search.offers.map(publicOffer),
    };
  });

  app.get<{ Params: { id: string } }>('/searches/:id', async (req, reply) => {
    const search = await deps.store.getSearch(req.params.id);
    if (!search) return reply.code(404).send({ error: 'not_found' });
    return {
      id: search.id,
      source: search.source,
      offers: search.offers.map(publicOffer),
    };
  });
}
