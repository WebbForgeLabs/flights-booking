import { z } from 'zod';
import { OfferSchema } from './search.js';

export const TravelerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
});

export const CardSchema = z.object({
  number: z.string().min(13).max(19),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(0).max(99),
  cvv: z.string().regex(/^\d{3}$/),
});

/** PAG-04: any client-supplied amount field is ignored by the API (stripped here). */
export const ReservationBodySchema = z.object({
  selectionId: z.string().min(1),
  traveler: TravelerSchema,
  card: CardSchema,
});

export const ReservationResponseSchema = z.object({
  reservationId: z.string().regex(/^FZ-[A-HJ-NP-Z2-9]{8}$/),
  totalCents: z.number().int().positive(),
  cardLast4: z.string().length(4),
  traveler: TravelerSchema,
});

export type ReservationResponse = z.infer<typeof ReservationResponseSchema>;

/** GET /reservations/:id includes the selected offer when still available. */
export const ReservationDetailSchema = ReservationResponseSchema.extend({
  offer: OfferSchema.nullable(),
});

export type ReservationDetail = z.infer<typeof ReservationDetailSchema>;
