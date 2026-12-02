import { randomBytes } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CSRF_COOKIE, CSRF_MAX_AGE_SECONDS } from './constants.js';

export function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const rawVal = part.slice(eq + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function isSecureRequest(req: FastifyRequest): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  if (req.protocol === 'https') return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0]?.trim().toLowerCase() === 'https') {
    return true;
  }
  return false;
}

function formatCookie(
  name: string,
  value: string,
  opts: { httpOnly: boolean; maxAge: number; secure: boolean }
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${opts.maxAge}`,
  ];
  if (opts.httpOnly) parts.push('HttpOnly');
  if (opts.secure) parts.push('Secure');
  return parts.join('; ');
}

/** Issue a readable fz_csrf cookie when the request has none. */
export function ensureCsrfCookie(
  req: FastifyRequest,
  reply: FastifyReply
): string {
  const existing = parseCookies(req.headers.cookie)[CSRF_COOKIE];
  if (existing) return existing;
  const token = randomBytes(24).toString('base64url');
  reply.header(
    'set-cookie',
    formatCookie(CSRF_COOKIE, token, {
      httpOnly: false,
      maxAge: CSRF_MAX_AGE_SECONDS,
      secure: isSecureRequest(req),
    })
  );
  return token;
}
