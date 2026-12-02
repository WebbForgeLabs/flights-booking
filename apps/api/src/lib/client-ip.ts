import type { FastifyRequest } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    clientIpHeader?: string;
  }
}

export function clientIp(req: FastifyRequest): string {
  const header = req.server.clientIpHeader;
  if (!header) return req.ip;
  const raw = req.headers[header];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.split(',')[0]?.trim();
  return value || req.ip;
}
