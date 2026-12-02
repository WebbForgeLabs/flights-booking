import { timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CSRF_COOKIE, CSRF_HEADER } from './constants.js';
import { parseCookies } from './cookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Anonymous double-submit CSRF (SEG-01).
 * why: there is no session; every unsafe method must present matching fz_csrf + x-csrf-token.
 */
export function createCsrfHook() {
  return async function csrfGuard(req: FastifyRequest, reply: FastifyReply) {
    if (SAFE_METHODS.has(req.method.toUpperCase())) return;

    const cookies = parseCookies(req.headers.cookie);
    const csrfCookie = cookies[CSRF_COOKIE] ?? '';
    const rawHeader = req.headers[CSRF_HEADER];
    const csrfHeader = typeof rawHeader === 'string' ? rawHeader.trim() : '';
    if (!constantTimeMatch(csrfCookie, csrfHeader)) {
      return reply.code(403).send({ error: 'csrf_failed' });
    }
  };
}
