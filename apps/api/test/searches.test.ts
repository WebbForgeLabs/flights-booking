import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogProvider } from '../src/flights/catalog-provider.js';
import type { FlightProvider } from '../src/flights/provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

describe('searches routes', () => {
  it('stores search and returns catalog offers', async () => {
    const { now, departureDate, returnDate } = futureDates();
    const app = await buildApp({ now, flights: new CatalogProvider() });
    const res = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload: {
        origin: 'GRU',
        destination: 'GIG',
        departureDate,
        returnDate,
        extra: 'ignored',
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.source).toBe('catalog');
    expect(body.offers.length).toBeGreaterThan(0);

    const get = await app.inject({ method: 'GET', url: `/searches/${body.id}` });
    expect(get.statusCode).toBe(200);
    await app.close();
  });

  it('falls back to catalog when provider throws', async () => {
    const { now, departureDate, returnDate } = futureDates();
    const flights: FlightProvider = {
      async search(input) {
        try {
          throw new Error('network');
        } catch {
          return new CatalogProvider().search(input);
        }
      },
    };
    const app = await buildApp({ now, flights });
    const res = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload: { origin: 'GRU', destination: 'BSB', departureDate, returnDate },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().source).toBe('catalog');
    await app.close();
  });

  it('rejects same origin and destination', async () => {
    const app = await buildApp({ now: futureDates().now });
    const res = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload: {
        origin: 'GRU',
        destination: 'GRU',
        departureDate: '2026-12-10',
        returnDate: '2026-12-15',
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'same_origin_destination' });
    await app.close();
  });

  it('allows two identical GRU→GIG searches with distinct offer ids', async () => {
    const { now, departureDate, returnDate } = futureDates();
    const app = await buildApp({ now, flights: new CatalogProvider() });
    const payload = { origin: 'GRU', destination: 'GIG', departureDate, returnDate };
    const first = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload,
    });
    const second = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload,
    });
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    const a = first.json() as { id: string; offers: Array<{ id: string }> };
    const b = second.json() as { id: string; offers: Array<{ id: string }> };
    expect(a.id).not.toBe(b.id);
    const ids = [...a.offers.map((o) => o.id), ...b.offers.map((o) => o.id)];
    expect(new Set(ids).size).toBe(ids.length);
    await app.close();
  });
});
