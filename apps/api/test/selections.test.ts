import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogProvider } from '../src/flights/catalog-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

async function createSearch(app: Awaited<ReturnType<typeof buildApp>>) {
  const { departureDate, returnDate } = futureDates();
  const res = await app.inject({
    method: 'POST',
    url: '/searches',
    headers: csrfHeaders(),
    payload: { origin: 'GRU', destination: 'GIG', departureDate, returnDate },
  });
  return res.json() as { id: string; offers: Array<{ id: string; priceCents: number }> };
}

describe('selections (SEL-01..03)', () => {
  it('creates selection for existing offer and returns itinerary', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogProvider() });
    const search = await createSearch(app);
    const offerId = search.offers[0]!.id;

    const sel = await app.inject({
      method: 'POST',
      url: '/selections',
      headers: csrfHeaders(),
      payload: { offerId },
    });
    expect(sel.statusCode).toBe(200);
    expect(sel.json().id).toBeTruthy();
    expect(sel.json().searchId).toBe(search.id);
    expect(sel.json().offer.segments.length).toBe(2);
    expect(sel.json().offer.priceCents).toBe(search.offers[0]!.priceCents);

    const get = await app.inject({ method: 'GET', url: `/selections/${sel.json().id}` });
    expect(get.statusCode).toBe(200);
    expect(get.json().offer.id).toBe(offerId);
    expect(get.json().searchId).toBe(search.id);
    await app.close();
  });

  it('returns 404 selection_not_found for unknown offer', async () => {
    const app = await buildApp({ now: futureDates().now });
    const res = await app.inject({
      method: 'POST',
      url: '/selections',
      headers: csrfHeaders(),
      payload: { offerId: 'missing' },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'selection_not_found' });
    await app.close();
  });
});
