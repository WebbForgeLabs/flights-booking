import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { SelecaoBodySchema } from '@zephyr/api-contracts';
import type { AppDeps } from '../lib/context.js';
import { ofertaPublica } from '../lib/map-oferta.js';

export async function selecoesRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  app.post('/selecoes', async (req, reply) => {
    const parsed = SelecaoBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const selecao = await deps.store.createSelecao(randomUUID(), parsed.data.ofertaId);
    if (!selecao) return reply.code(404).send({ error: 'selecao_inexistente' });
    return {
      id: selecao.id,
      buscaId: selecao.oferta.buscaId,
      oferta: ofertaPublica(selecao.oferta),
    };
  });

  app.get<{ Params: { id: string } }>('/selecoes/:id', async (req, reply) => {
    const selecao = await deps.store.getSelecao(req.params.id);
    if (!selecao) return reply.code(404).send({ error: 'not_found' });
    return {
      id: selecao.id,
      buscaId: selecao.oferta.buscaId,
      oferta: ofertaPublica(selecao.oferta),
    };
  });
}
