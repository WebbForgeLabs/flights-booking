import { describe, expect, it, vi } from 'vitest';
import { MemoryStore } from '@zephyr/db';
import { buildApp } from '../src/app.js';
import { CatalogProvider } from '../src/flights/catalog-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

describe('funnel e2e API (C18/C19 proxy)', () => {
  it('GRU-GIG approve path yields FZ- reservation', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogProvider() });
    const { departureDate, returnDate } = futureDates();
    const search = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload: { origin: 'GRU', destination: 'GIG', departureDate, returnDate },
    });
    expect(search.statusCode).toBe(200);
    const offerId = search.json().offers[0].id as string;

    const sel = await app.inject({
      method: 'POST',
      url: '/selections',
      headers: csrfHeaders(),
      payload: { offerId },
    });
    const selectionId = sel.json().id as string;

    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: csrfHeaders(),
      payload: {
        selectionId,
        traveler: { name: 'Diego', email: 'diego@example.com' },
        card: { number: '4242424242424242', month: 12, year: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().reservationId).toMatch(/^FZ-/);

    const get = await app.inject({
      method: 'GET',
      url: `/reservations/${res.json().reservationId}`,
    });
    expect(get.statusCode).toBe(200);
    await app.close();
  });

  it('decline path does not create reservation', async () => {
    const store = new MemoryStore();
    const createReservation = vi.spyOn(store, 'createReservation');
    const app = await buildApp({
      now: futureDates().now,
      flights: new CatalogProvider(),
      store,
    });
    const { departureDate, returnDate } = futureDates();
    const search = await app.inject({
      method: 'POST',
      url: '/searches',
      headers: csrfHeaders(),
      payload: { origin: 'GRU', destination: 'GIG', departureDate, returnDate },
    });
    const offerId = search.json().offers[0].id as string;
    const sel = await app.inject({
      method: 'POST',
      url: '/selections',
      headers: csrfHeaders(),
      payload: { offerId },
    });
    const selectionId = sel.json().id as string;

    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: csrfHeaders(),
      payload: {
        selectionId,
        traveler: { name: 'Diego', email: 'diego@example.com' },
        card: { number: '4000000000000002', month: 12, year: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(402);
    expect(createReservation).not.toHaveBeenCalled();
    await app.close();
  });
});
