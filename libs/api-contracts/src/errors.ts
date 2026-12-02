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
  'selecao_inexistente',
  'pagamento_recusado',
  'internal_error',
  'network_error',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
