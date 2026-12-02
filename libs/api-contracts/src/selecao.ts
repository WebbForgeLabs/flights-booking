import { z } from 'zod';
import { OfertaSchema } from './busca.js';

export const SelecaoBodySchema = z.object({
  ofertaId: z.string().min(1),
});

export const SelecaoResponseSchema = z.object({
  id: z.string(),
  oferta: OfertaSchema,
});
