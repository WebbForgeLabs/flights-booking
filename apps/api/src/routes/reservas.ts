import type { FastifyInstance } from 'fastify';
import { ReservaBodySchema } from '@zephyr/api-contracts';
import { gerarReservationId, reservationIdValido, validarCartao } from '@zephyr/domain';
import type { AppDeps } from '../lib/context.js';
import { ofertaPublica } from '../lib/map-oferta.js';
import { buildRateLimits, DEFAULT_RATE_LIMITS } from '../lib/rate-limits.js';

export async function reservasRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  const limits = buildRateLimits(app.rateLimitBudgets ?? DEFAULT_RATE_LIMITS);

  app.post('/reservas', limits.reservas, async (req, reply) => {
    const parsed = ReservaBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const body = parsed.data;

    const motivo = validarCartao({
      numero: body.cartao.numero,
      mes: body.cartao.mes,
      ano: body.cartao.ano,
      cvv: body.cartao.cvv,
      now: deps.now(),
    });
    if (motivo) return reply.code(400).send({ error: 'invalid_body' });

    const selecao = await deps.store.getSelecao(body.selecaoId);
    if (!selecao) return reply.code(404).send({ error: 'selecao_inexistente' });

    // invariant: charge the stored offer price, never a client-supplied amount (PAG-04).
    const totalCentavos = selecao.oferta.precoCentavos;
    const charge = await deps.payments.charge({
      pan: body.cartao.numero,
      cvv: body.cartao.cvv,
      mes: body.cartao.mes,
      ano: body.cartao.ano,
      amountCentavos: totalCentavos,
    });
    if (charge.status === 'declined') {
      return reply.code(402).send({ error: 'pagamento_recusado' });
    }

    let reservationId = gerarReservationId();
    for (let i = 0; i < 5; i += 1) {
      const existing = await deps.store.getReserva(reservationId);
      if (!existing) break;
      reservationId = gerarReservationId();
    }

    const reserva = await deps.store.createReserva({
      reservationId,
      selecaoId: selecao.id,
      totalCentavos,
      viajanteNome: body.viajante.nome,
      viajanteEmail: body.viajante.email,
      cartaoFinal: charge.last4,
    });

    return {
      reservationId: reserva.reservationId,
      totalCentavos: reserva.totalCentavos,
      cartaoFinal: reserva.cartaoFinal,
      viajante: { nome: reserva.viajanteNome, email: reserva.viajanteEmail },
    };
  });

  app.get<{ Params: { id: string } }>('/reservas/:id', async (req, reply) => {
    if (!reservationIdValido(req.params.id)) {
      return reply.code(404).send({ error: 'not_found' });
    }
    const reserva = await deps.store.getReserva(req.params.id);
    if (!reserva) return reply.code(404).send({ error: 'not_found' });
    const selecao = await deps.store.getSelecao(reserva.selecaoId);
    return {
      reservationId: reserva.reservationId,
      totalCentavos: reserva.totalCentavos,
      cartaoFinal: reserva.cartaoFinal,
      viajante: { nome: reserva.viajanteNome, email: reserva.viajanteEmail },
      oferta: selecao ? ofertaPublica(selecao.oferta) : null,
    };
  });
}
