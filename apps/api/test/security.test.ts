import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CSRF_COOKIE, CSRF_HEADER } from '../src/lib/constants.js';
import { csrfHeaders, futureDates } from './helpers.js';

function parseSetCookie(
  headers: string | string[] | undefined,
): Record<string, { value: string; raw: string }> {
  const list = Array.isArray(headers) ? headers : headers ? [headers] : [];
  const out: Record<string, { value: string; raw: string }> = {};
  for (const line of list) {
    const [nv] = line.split(';');
    if (!nv) continue;
    const eq = nv.indexOf('=');
    if (eq <= 0) continue;
    out[nv.slice(0, eq).trim()] = {
      value: decodeURIComponent(nv.slice(eq + 1).trim()),
      raw: line,
    };
  }
  return out;
}

const searchBody = {
  origin: 'GRU',
  destination: 'GIG',
  departureDate: '2026-12-10',
  returnDate: '2026-12-15',
};

describe('security — anonymous CSRF (SEG-01)', () => {
  it('issues readable fz_csrf on first GET and rejects POST without matching header', async () => {
    const { now } = futureDates();
    const app = await buildApp({ now });
    const getRes = await app.inject({ method: 'GET', url: '/health' });
    expect(getRes.statusCode).toBe(200);
    const cookies = parseSetCookie(getRes.headers['set-cookie']);
    expect(cookies[CSRF_COOKIE]?.value).toBeTruthy();
    expect(cookies[CSRF_COOKIE]?.raw).not.toMatch(/HttpOnly/i);

    const noHeader = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: { cookie: `${CSRF_COOKIE}=${cookies[CSRF_COOKIE]!.value}` },
      payload: searchBody,
    });
    expect(noHeader.statusCode).toBe(403);
    expect(noHeader.json()).toEqual({ error: 'csrf_failed' });

    const ok = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: {
        cookie: `${CSRF_COOKIE}=${cookies[CSRF_COOKIE]!.value}`,
        [CSRF_HEADER]: cookies[CSRF_COOKIE]!.value,
      },
      payload: searchBody,
    });
    expect(ok.statusCode).toBe(200);
    await app.close();
  });

  it('rejects POST with no cookie at all', async () => {
    const app = await buildApp({ now: futureDates().now });
    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: { [CSRF_HEADER]: 'orphan' },
      payload: {},
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ error: 'csrf_failed' });
    await app.close();
  });
});

describe('security — rate limit by IP (SEG-04)', () => {
  it('returns 429 rate_limited after POST /searches budget is exhausted', async () => {
    const app = await buildApp({
      now: futureDates().now,
      rateLimits: { searches: 2, selections: 2, reservations: 2 },
    });
    const headers = csrfHeaders();

    expect(
      (await app.inject({ method: 'POST', url: '/searches', headers, payload: searchBody }))
        .statusCode,
    ).toBe(200);
    expect(
      (await app.inject({ method: 'POST', url: '/searches', headers, payload: searchBody }))
        .statusCode,
    ).toBe(200);
    const blocked = await app.inject({
      method: 'POST',
      url: '/searches',
      headers,
      payload: searchBody,
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toMatchObject({ error: 'rate_limited' });
    await app.close();
  });

  it('returns 429 rate_limited after POST /selections budget is exhausted', async () => {
    const app = await buildApp({
      now: futureDates().now,
      rateLimits: { searches: 30, selections: 2, reservations: 20 },
    });
    const headers = csrfHeaders();
    const search = await app.inject({
      method: 'POST',
      url: '/searches',
      headers,
      payload: searchBody,
    });
    expect(search.statusCode).toBe(200);
    const offerId = search.json().offers[0].id as string;

    expect(
      (await app.inject({ method: 'POST', url: '/selections', headers, payload: { offerId } }))
        .statusCode,
    ).toBe(200);
    expect(
      (await app.inject({ method: 'POST', url: '/selections', headers, payload: { offerId } }))
        .statusCode,
    ).toBe(200);
    const blocked = await app.inject({
      method: 'POST',
      url: '/selections',
      headers,
      payload: { offerId },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toMatchObject({ error: 'rate_limited' });
    await app.close();
  });
});
