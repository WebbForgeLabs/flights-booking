import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../src/memory-store.js';

describe('MemoryStore', () => {
  it('persists search, selection and reservation with last4 only', async () => {
    const store = new MemoryStore();
    const search = await store.createSearch({
      id: 'b1',
      origin: 'GRU',
      destination: 'GIG',
      departureDate: '2026-12-10',
      returnDate: '2026-12-15',
      source: 'catalog',
      offers: [
        {
          id: 'o1',
          priceCents: 19900,
          segments: [
            {
              direction: 'outbound',
              origin: 'GRU',
              destination: 'GIG',
              date: '2026-12-10',
              departure: '08:00',
              arrival: '09:10',
              durationMin: 70,
              airline: 'GOL',
              stops: 0,
            },
            {
              direction: 'return',
              origin: 'GIG',
              destination: 'GRU',
              date: '2026-12-15',
              departure: '18:00',
              arrival: '19:10',
              durationMin: 70,
              airline: 'GOL',
              stops: 0,
            },
          ],
        },
      ],
    });
    expect(search.offers).toHaveLength(1);

    const selection = await store.createSelection('s1', 'o1');
    expect(selection?.offer.priceCents).toBe(19900);

    const reservation = await store.createReservation({
      reservationId: 'FZ-ABCD2345',
      selectionId: 's1',
      totalCents: 19900,
      travelerName: 'Ana',
      travelerEmail: 'ana@example.com',
      cardLast4: '4242',
    });
    expect(reservation.cardLast4).toBe('4242');
    expect(JSON.stringify(reservation)).not.toMatch(/4242424242424242/);
  });
});
