import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { BuscaBodySchema } from '@zephyr/api-contracts';
import { validarDatasBusca } from '@zephyr/domain';
import type { AppDeps } from '../lib/context.js';
import { ofertaPublica } from '../lib/map-oferta.js';
import { buildRateLimits, DEFAULT_RATE_LIMITS } from '../lib/rate-limits.js';

export async function buscasRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  const limits = buildRateLimits(app.rateLimitBudgets ?? DEFAULT_RATE_LIMITS);

  app.post('/buscas', limits.buscas, async (req, reply) => {
    const parsed = BuscaBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const body = parsed.data;
    const motivo = validarDatasBusca({ ...body, now: deps.now() });
    if (motivo) return reply.code(400).send({ error: 'invalid_body' });

    const result = await deps.flights.buscar(body);
    // why: catalog/duffel offer ids are not globally unique; ofertas.id is a PK.
    const busca = await deps.store.createBusca({
      id: randomUUID(),
      origem: body.origem,
      destino: body.destino,
      ida: body.ida,
      volta: body.volta,
      fonte: result.fonte,
      ofertas: result.ofertas.map((o) => ({
        id: randomUUID(),
        precoCentavos: o.precoCentavos,
        trechos: o.trechos,
      })),
    });

    return {
      id: busca.id,
      fonte: busca.fonte,
      ofertas: busca.ofertas.map(ofertaPublica),
    };
  });

  app.get<{ Params: { id: string } }>('/buscas/:id', async (req, reply) => {
    const busca = await deps.store.getBusca(req.params.id);
    if (!busca) return reply.code(404).send({ error: 'not_found' });
    return {
      id: busca.id,
      fonte: busca.fonte,
      ofertas: busca.ofertas.map(ofertaPublica),
    };
  });
}
