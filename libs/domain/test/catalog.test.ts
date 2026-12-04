import { describe, expect, it } from 'vitest';
import { generateCatalogOffers } from '../src/catalog.js';

describe('catalog — never empty (BUSCA-05)', () => {
  it('returns offers for a known route', () => {
    const offers = generateCatalogOffers({
      origin: 'GRU',
      destination: 'GIG',
      departureDate: '2026-12-10',
      returnDate: '2026-12-15',
    });
    expect(offers.length).toBeGreaterThan(0);
    expect(offers[0]!.segments).toHaveLength(2);
    expect(offers[0]!.priceCents).toBeGreaterThan(0);
  });

  it('returns offers for an uncommon IATA pair', () => {
    const offers = generateCatalogOffers({
      origin: 'XYZ',
      destination: 'QWE',
      departureDate: '2026-12-10',
      returnDate: '2026-12-20',
    });
    expect(offers.length).toBeGreaterThan(0);
  });

  it('is deterministic for the same inputs', () => {
    const a = generateCatalogOffers({
      origin: 'GRU',
      destination: 'BSB',
      departureDate: '2026-12-10',
      returnDate: '2026-12-12',
    });
    const b = generateCatalogOffers({
      origin: 'GRU',
      destination: 'BSB',
      departureDate: '2026-12-10',
      returnDate: '2026-12-12',
    });
    expect(a).toEqual(b);
  });
});
