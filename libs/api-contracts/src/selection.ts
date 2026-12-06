import { z } from 'zod';
import { OfferSchema } from './search.js';

export const SelectionBodySchema = z.object({
  offerId: z.string().min(1),
});

export const SelectionResponseSchema = z.object({
  id: z.string(),
  // why: review "Back" must rebuild /flights?searchId=… without relying on history.
  searchId: z.string().min(1),
  offer: OfferSchema,
});

export type SelectionResponse = z.infer<typeof SelectionResponseSchema>;
