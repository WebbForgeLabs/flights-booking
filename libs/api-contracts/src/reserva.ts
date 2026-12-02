import { z } from 'zod';

export const ViajanteSchema = z.object({
  nome: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
});

export const CartaoSchema = z.object({
  numero: z.string().min(13).max(19),
  mes: z.number().int().min(1).max(12),
  ano: z.number().int().min(0).max(99),
  cvv: z.string().regex(/^\d{3}$/),
});

/** PAG-04: any client-supplied amount field is ignored by the API (stripped here). */
export const ReservaBodySchema = z.object({
  selecaoId: z.string().min(1),
  viajante: ViajanteSchema,
  cartao: CartaoSchema,
});

export const ReservaResponseSchema = z.object({
  reservationId: z.string().regex(/^FZ-[A-HJ-NP-Z2-9]{8}$/),
  totalCentavos: z.number().int().positive(),
  cartaoFinal: z.string().length(4),
  viajante: ViajanteSchema,
});
