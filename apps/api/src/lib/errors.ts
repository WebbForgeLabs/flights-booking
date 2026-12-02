import type { FastifyInstance } from 'fastify';

const STATUS_CODES: Record<number, string> = {
  400: 'invalid_body',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  429: 'rate_limited',
};

export function badJsonError(cause: unknown): Error {
  return Object.assign(new Error('invalid_json', { cause }), { statusCode: 400 });
}

function statusOf(error: unknown): number {
  const status = (error as { statusCode?: unknown } | null)?.statusCode;
  return typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
}

export function installErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const status = statusOf(error);
    if (status >= 500) {
      request.log.error({ err: error }, 'unhandled error');
      return reply.code(500).send({ error: 'internal_error' });
    }
    const code =
      typeof (error as { error?: unknown })?.error === 'string'
        ? ((error as { error: string }).error)
        : (STATUS_CODES[status] ?? 'bad_request');
    return reply.code(status).send({ error: code });
  });

  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: 'not_found' }));
}
