import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../middleware';
import { buildSecurityHeaders } from './security-headers';
import { GET as proxyGet, POST as proxyPost } from '../app/api/[...path]/route';

describe('web security — CSP nonce middleware (SEG-05)', () => {
  const prevEnv = process.env.NODE_ENV;

  afterEach(() => {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
  });

  it('emits unique per-request nonces and strict CSP directives in production', () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    const r1 = middleware(new NextRequest('https://app.example.com/'));
    const r2 = middleware(new NextRequest('https://app.example.com/'));
    const csp1 = r1.headers.get('content-security-policy') ?? '';
    const csp2 = r2.headers.get('content-security-policy') ?? '';
    expect(csp1).toContain("'strict-dynamic'");
    expect(csp1).not.toContain("'unsafe-eval'");
    expect(csp1).toContain("frame-ancestors 'none'");
    expect(csp1).toContain('upgrade-insecure-requests');
    expect(csp1).not.toBe(csp2);
  });

  it('applies transport security headers including HSTS in production', () => {
    const hdrs = Object.fromEntries(
      buildSecurityHeaders(true).map((h) => [h.key, h.value])
    );
    expect(hdrs['X-Frame-Options']).toBe('DENY');
    expect(hdrs['X-Content-Type-Options']).toBe('nosniff');
    expect(hdrs['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(hdrs['Cross-Origin-Resource-Policy']).toBe('same-origin');
    expect(hdrs['Strict-Transport-Security']).toMatch(/max-age=63072000/);
  });
});

describe('web security — BFF /api/[...path] (SEG-02, SEG-03)', () => {
  const prevFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = prevFetch;
  });

  it('blocks disallowed roots, path traversal, and cross-origin POST', async () => {
    const unlisted = await proxyGet(
      new NextRequest('https://app.example.com/api/internal/metrics'),
      { params: Promise.resolve({ path: ['internal', 'metrics'] }) }
    );
    expect(unlisted.status).toBe(404);

    const traversal = await proxyGet(
      new NextRequest('https://app.example.com/api/searches/..'),
      { params: Promise.resolve({ path: ['searches', '..'] }) }
    );
    expect(traversal.status).toBe(404);

    const badOrigin = await proxyPost(
      new NextRequest('https://app.example.com/api/searches', {
        method: 'POST',
        headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
        body: '{}',
      }),
      { params: Promise.resolve({ path: ['searches'] }) }
    );
    expect(badOrigin.status).toBe(403);
    expect(await badOrigin.json()).toEqual({ error: 'csrf_failed' });
  });

  it('strips Domain= from Set-Cookie and forwards 204 without body', async () => {
    globalThis.fetch = vi.fn(async () => {
      const headers = new Headers();
      headers.append(
        'set-cookie',
        'fz_csrf=abc; Domain=api.example.com; Path=/; SameSite=Lax'
      );
      return new Response(null, { status: 204, headers });
    }) as typeof fetch;

    const res = await proxyPost(
      new NextRequest('https://app.example.com/api/searches', {
        method: 'POST',
        headers: {
          origin: 'https://app.example.com',
          cookie: 'fz_csrf=abc',
          'x-csrf-token': 'abc',
        },
      }),
      { params: Promise.resolve({ path: ['searches'] }) }
    );
    expect(res.status).toBe(204);
    const cookie = res.headers.get('set-cookie') ?? '';
    expect(cookie).toContain('fz_csrf=abc');
    expect(cookie).not.toMatch(/Domain=/i);
  });
});
