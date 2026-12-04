import { z } from 'zod';

export const ErrorEnvelopeSchema = z.object({
  error: z.string(),
});

export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;

export const ERROR_CODES = [
  'invalid_body',
  'not_found',
  'csrf_failed',
  'rate_limited',
  'selection_not_found',
  'payment_declined',
  'internal_error',
  'network_error',
  'same_origin_destination',
  'departure_in_past',
  'return_before_departure',
  'invalid_date',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
