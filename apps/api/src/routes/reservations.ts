import type { FastifyInstance } from 'fastify';
import { ReservationBodySchema } from '@zephyr/api-contracts';
import { generateReservationId, isValidReservationId, validateCard } from '@zephyr/domain';
import type { AppDeps } from '../lib/context.js';
import { publicOffer } from '../lib/map-offer.js';
import { buildRateLimits, DEFAULT_RATE_LIMITS } from '../lib/rate-limits.js';

export async function reservationsRoutes(app: FastifyInstance, deps: AppDeps): Promise<void> {
  const limits = buildRateLimits(app.rateLimitBudgets ?? DEFAULT_RATE_LIMITS);

  app.post('/reservations', limits.reservations, async (req, reply) => {
    const parsed = ReservationBodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_body' });
    const body = parsed.data;

    const issue = validateCard({
      number: body.card.number,
      month: body.card.month,
      year: body.card.year,
      cvv: body.card.cvv,
      now: deps.now(),
    });
    if (issue) return reply.code(400).send({ error: 'invalid_body' });

    const selection = await deps.store.getSelection(body.selectionId);
    if (!selection) return reply.code(404).send({ error: 'selection_not_found' });

    // invariant: charge the stored offer price, never a client-supplied amount (PAG-04).
    const totalCents = selection.offer.priceCents;
    const charge = await deps.payments.charge({
      pan: body.card.number,
      cvv: body.card.cvv,
      month: body.card.month,
      year: body.card.year,
      amountCents: totalCents,
    });
    if (charge.status === 'declined') {
      return reply.code(402).send({ error: 'payment_declined' });
    }

    let reservationId = generateReservationId();
    for (let i = 0; i < 5; i += 1) {
      const existing = await deps.store.getReservation(reservationId);
      if (!existing) break;
      reservationId = generateReservationId();
    }

    const reservation = await deps.store.createReservation({
      reservationId,
      selectionId: selection.id,
      totalCents,
      travelerName: body.traveler.name,
      travelerEmail: body.traveler.email,
      cardLast4: charge.last4,
    });

    return {
      reservationId: reservation.reservationId,
      totalCents: reservation.totalCents,
      cardLast4: reservation.cardLast4,
      traveler: { name: reservation.travelerName, email: reservation.travelerEmail },
    };
  });

  app.get<{ Params: { id: string } }>('/reservations/:id', async (req, reply) => {
    if (!isValidReservationId(req.params.id)) {
      return reply.code(404).send({ error: 'not_found' });
    }
    const reservation = await deps.store.getReservation(req.params.id);
    if (!reservation) return reply.code(404).send({ error: 'not_found' });
    const selection = await deps.store.getSelection(reservation.selectionId);
    return {
      reservationId: reservation.reservationId,
      totalCents: reservation.totalCents,
      cardLast4: reservation.cardLast4,
      traveler: { name: reservation.travelerName, email: reservation.travelerEmail },
      offer: selection ? publicOffer(selection.offer) : null,
    };
  });
}
