import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogProvider } from '../src/flights/catalog-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

async function readySelection(app: Awaited<ReturnType<typeof buildApp>>) {
  const { departureDate, returnDate } = futureDates();
  const search = await app.inject({
    method: 'POST',
    url: '/searches',
    headers: csrfHeaders(),
    payload: { origin: 'GRU', destination: 'GIG', departureDate, returnDate },
  });
  const offerId = search.json().offers[0].id as string;
  const price = search.json().offers[0].priceCents as number;
  const sel = await app.inject({
    method: 'POST',
    url: '/selections',
    headers: csrfHeaders(),
    payload: { offerId },
  });
  return { selectionId: sel.json().id as string, price };
}

const traveler = { name: 'Ana Silva', email: 'ana@example.com' };

describe('reservations (PAG-01,02,04,05,06,07)', () => {
  it('approves 4242 card, stores last4 only, ignores client amount', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogProvider() });
    const { selectionId, price } = await readySelection(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: csrfHeaders(),
      payload: {
        selectionId,
        traveler,
        card: { number: '4242424242424242', month: 12, year: 30, cvv: '123' },
        amount: 1,
        totalCents: 1,
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.reservationId).toMatch(/^FZ-[A-HJ-NP-Z2-9]{8}$/);
    expect(body.totalCents).toBe(price);
    expect(body.cardLast4).toBe('4242');
    expect(JSON.stringify(body)).not.toMatch(/4242424242424242/);
    expect(JSON.stringify(body)).not.toMatch(/"123"/);

    const get = await app.inject({ method: 'GET', url: `/reservations/${body.reservationId}` });
    expect(get.statusCode).toBe(200);
    expect(get.json().cardLast4).toBe('4242');
    expect(get.json().traveler.name).toBe('Ana Silva');
    await app.close();
  });

  it('declines 4000…0002 without creating reservation', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogProvider() });
    const { selectionId } = await readySelection(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: csrfHeaders(),
      payload: {
        selectionId,
        traveler,
        card: { number: '4000000000000002', month: 12, year: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(402);
    expect(res.json()).toEqual({ error: 'payment_declined' });
    await app.close();
  });

  it('rejects invalid card as invalid_body', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogProvider() });
    const { selectionId } = await readySelection(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservations',
      headers: csrfHeaders(),
      payload: {
        selectionId,
        traveler,
        card: { number: '4242424242424241', month: 12, year: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'invalid_body' });
    await app.close();
  });
});
