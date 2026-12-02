import { z } from 'zod';

const Iata = z
  .string()
  .trim()
  .length(3)
  .regex(/^[A-Za-z]{3}$/)
  .transform((s) => s.toUpperCase());

const DataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** BUSCA-07: unknown keys stripped by Zod object default. */
export const BuscaBodySchema = z.object({
  origem: Iata,
  destino: Iata,
  ida: DataIso,
  volta: DataIso,
});

export type BuscaBody = z.infer<typeof BuscaBodySchema>;

export const TrechoSchema = z.object({
  sentido: z.enum(['ida', 'volta']),
  origem: z.string(),
  destino: z.string(),
  data: DataIso,
  partida: z.string(),
  chegada: z.string(),
  duracaoMin: z.number().int().positive(),
  companhia: z.string(),
  paradas: z.number().int().nonnegative(),
});

export const OfertaSchema = z.object({
  id: z.string(),
  precoCentavos: z.number().int().positive(),
  moeda: z.literal('BRL'),
  trechos: z.array(TrechoSchema).min(1),
});

export const BuscaResponseSchema = z.object({
  id: z.string(),
  fonte: z.enum(['catalogo', 'duffel']),
  ofertas: z.array(OfertaSchema),
});
