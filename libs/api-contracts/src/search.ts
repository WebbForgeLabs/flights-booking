import { z } from 'zod';

const Iata = z
  .string()
  .trim()
  .length(3)
  .regex(/^[A-Za-z]{3}$/)
  .transform((s) => s.toUpperCase());

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** BUSCA-07: unknown keys stripped by Zod object default. */
export const SearchBodySchema = z.object({
  origin: Iata,
  destination: Iata,
  departureDate: IsoDate,
  returnDate: IsoDate,
});

export type SearchBody = z.infer<typeof SearchBodySchema>;

export const SegmentSchema = z.object({
  direction: z.enum(['outbound', 'return']),
  origin: z.string(),
  destination: z.string(),
  date: IsoDate,
  departure: z.string(),
  arrival: z.string(),
  durationMin: z.number().int().positive(),
  airline: z.string(),
  stops: z.number().int().nonnegative(),
});

export type Segment = z.infer<typeof SegmentSchema>;

export const OfferSchema = z.object({
  id: z.string(),
  priceCents: z.number().int().positive(),
  currency: z.literal('BRL'),
  segments: z.array(SegmentSchema).min(1),
});

export type Offer = z.infer<typeof OfferSchema>;

export const SearchResponseSchema = z.object({
  id: z.string(),
  source: z.enum(['catalog', 'duffel']),
  offers: z.array(OfferSchema),
});

export type SearchResult = z.infer<typeof SearchResponseSchema>;
