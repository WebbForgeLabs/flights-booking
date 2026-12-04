import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { PgStore, runMigrations } from '@zephyr/db';

const url = process.env.TEST_DATABASE_URL;

describe.runIf(Boolean(url))('pg-real store persistence', () => {
  let pool: pg.Pool;
  let store: PgStore;

  beforeAll(async () => {
    await runMigrations(url!);
    pool = new pg.Pool({ connectionString: url });
    store = new PgStore(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it('writes search selection reservation and schema has only cartao_final', async () => {
    expect(await store.ping()).toBe(true);
    const stamp = Date.now();
    const searchId = `b-${stamp}`;
    const offerId = `o-${stamp}`;
    const selectionId = `s-${stamp}`;

    await store.createSearch({
      id: searchId,
      origin: 'GRU',
      destination: 'GIG',
      departureDate: '2026-12-10',
      returnDate: '2026-12-15',
      source: 'catalog',
      offers: [
        {
          id: offerId,
          priceCents: 25000,
          segments: [
            {
              direction: 'outbound',
              origin: 'GRU',
              destination: 'GIG',
              date: '2026-12-10',
              departure: '10:00',
              arrival: '11:05',
              durationMin: 65,
              airline: 'LATAM',
              stops: 0,
            },
            {
              direction: 'return',
              origin: 'GIG',
              destination: 'GRU',
              date: '2026-12-15',
              departure: '20:00',
              arrival: '21:05',
              durationMin: 65,
              airline: 'LATAM',
              stops: 0,
            },
          ],
        },
      ],
    });

    const selection = await store.createSelection(selectionId, offerId);
    expect(selection).not.toBeNull();

    const rid = 'FZ-PGREAL23';
    const reservation = await store.createReservation({
      reservationId: rid,
      selectionId: selection!.id,
      totalCents: 25000,
      travelerName: 'Bruno',
      travelerEmail: 'bruno@example.com',
      cardLast4: '4242',
    });
    expect(reservation.cardLast4).toBe('4242');
    expect(await store.getReservation(rid)).not.toBeNull();

    const cols = await pool.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name = 'reservas'`,
    );
    const names = cols.rows.map((r: { column_name: string }) => r.column_name);
    expect(names).not.toContain('pan');
    expect(names).not.toContain('cvv');
    expect(names).toContain('cartao_final');
  });
});
