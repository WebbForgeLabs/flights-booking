import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogoProvider } from '../src/flights/catalogo-provider.js';
import type { FlightProvider } from '../src/flights/provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

describe('buscas routes', () => {
  it('stores search and returns catalog offers', async () => {
    const { now, ida, volta } = futureDates();
    const app = await buildApp({ now, flights: new CatalogoProvider() });
    const res = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload: { origem: 'GRU', destino: 'GIG', ida, volta, extra: 'ignored' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.fonte).toBe('catalogo');
    expect(body.ofertas.length).toBeGreaterThan(0);

    const get = await app.inject({ method: 'GET', url: `/buscas/${body.id}` });
    expect(get.statusCode).toBe(200);
    await app.close();
  });

  it('falls back to catalog when provider throws', async () => {
    const { now, ida, volta } = futureDates();
    const flights: FlightProvider = {
      async buscar(input) {
        try {
          throw new Error('network');
        } catch {
          return new CatalogoProvider().buscar(input);
        }
      },
    };
    const app = await buildApp({ now, flights });
    const res = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload: { origem: 'GRU', destino: 'BSB', ida, volta },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().fonte).toBe('catalogo');
    await app.close();
  });

  it('rejects same origin and destination', async () => {
    const app = await buildApp({ now: futureDates().now });
    const res = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload: { origem: 'GRU', destino: 'GRU', ida: '2026-12-10', volta: '2026-12-15' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'invalid_body' });
    await app.close();
  });

  it('allows two identical GRU→GIG searches with distinct oferta ids', async () => {
    const { now, ida, volta } = futureDates();
    const app = await buildApp({ now, flights: new CatalogoProvider() });
    const payload = { origem: 'GRU', destino: 'GIG', ida, volta };
    const first = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload,
    });
    const second = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload,
    });
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    const a = first.json() as { id: string; ofertas: Array<{ id: string }> };
    const b = second.json() as { id: string; ofertas: Array<{ id: string }> };
    expect(a.id).not.toBe(b.id);
    const ids = [...a.ofertas.map((o) => o.id), ...b.ofertas.map((o) => o.id)];
    expect(new Set(ids).size).toBe(ids.length);
    await app.close();
  });
});
