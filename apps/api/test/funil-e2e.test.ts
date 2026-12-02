import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogoProvider } from '../src/flights/catalogo-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

describe('funil e2e API (C18/C19 proxy)', () => {
  it('GRU-GIG approve path yields FZ- reservation', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const { ida, volta } = futureDates();
    const busca = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload: { origem: 'GRU', destino: 'GIG', ida, volta },
    });
    expect(busca.statusCode).toBe(200);
    const ofertaId = busca.json().ofertas[0].id as string;

    const sel = await app.inject({
      method: 'POST',
      url: '/selecoes',
      headers: csrfHeaders(),
      payload: { ofertaId },
    });
    const selecaoId = sel.json().id as string;

    const res = await app.inject({
      method: 'POST',
      url: '/reservas',
      headers: csrfHeaders(),
      payload: {
        selecaoId,
        viajante: { nome: 'Diego', email: 'diego@example.com' },
        cartao: { numero: '4242424242424242', mes: 12, ano: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().reservationId).toMatch(/^FZ-/);

    const get = await app.inject({
      method: 'GET',
      url: `/reservas/${res.json().reservationId}`,
    });
    expect(get.statusCode).toBe(200);
    await app.close();
  });

  it('decline path does not create reservation', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const { ida, volta } = futureDates();
    const busca = await app.inject({
      method: 'POST',
      url: '/buscas',
      headers: csrfHeaders(),
      payload: { origem: 'GRU', destino: 'GIG', ida, volta },
    });
    const ofertaId = busca.json().ofertas[0].id as string;
    const sel = await app.inject({
      method: 'POST',
      url: '/selecoes',
      headers: csrfHeaders(),
      payload: { ofertaId },
    });
    const selecaoId = sel.json().id as string;

    const res = await app.inject({
      method: 'POST',
      url: '/reservas',
      headers: csrfHeaders(),
      payload: {
        selecaoId,
        viajante: { nome: 'Diego', email: 'diego@example.com' },
        cartao: { numero: '4000000000000002', mes: 12, ano: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(402);

    const missing = await app.inject({ method: 'GET', url: '/reservas/FZ-MISSING1' });
    expect(missing.statusCode).toBe(404);
    await app.close();
  });
});
