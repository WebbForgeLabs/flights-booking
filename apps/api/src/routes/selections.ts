import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { SelectionBodySchema } from '@zephyr/api-contracts';
import type { AppDeps } from '../lib/context.js';
import { publicOffer } from '../lib/map-offer.js';
import { buildRateLimits, DEFAULT_RATE_LIMITS } from '../lib/rate-limits.js';

export async function selectionsRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  const limits = buildRateLimits(app.rateLimitBudgets ?? DEFAULT_RATE_LIMITS);

  app.post('/selections', limits.selections, async (req, reply) => {
    const parsed = SelectionBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const selection = await deps.store.createSelection(randomUUID(), parsed.data.offerId);
    if (!selection) return reply.code(404).send({ error: 'selection_not_found' });
    return {
      id: selection.id,
      searchId: selection.offer.searchId,
      offer: publicOffer(selection.offer),
    };
  });

  app.get<{ Params: { id: string } }>('/selections/:id', async (req, reply) => {
    const selection = await deps.store.getSelection(req.params.id);
    if (!selection) return reply.code(404).send({ error: 'not_found' });
    return {
      id: selection.id,
      searchId: selection.offer.searchId,
      offer: publicOffer(selection.offer),
    };
  });
}
