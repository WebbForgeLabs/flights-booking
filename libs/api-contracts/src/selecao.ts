import { z } from 'zod';
import { OfertaSchema } from './busca.js';

export const SelecaoBodySchema = z.object({
  ofertaId: z.string().min(1),
});

export const SelecaoResponseSchema = z.object({
  id: z.string(),
  // why: review "Voltar" must rebuild /voos?buscaId=… without relying on history.
  buscaId: z.string().min(1),
  oferta: OfertaSchema,
});
