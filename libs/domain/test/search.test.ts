import { describe, expect, it } from 'vitest';
import { validateSearchDates } from '../src/dates.js';

describe('search dates origin destination BUSCA-02 to BUSCA-04', () => {
  const noonSp = new Date('2026-12-02T15:00:00.000Z');

  it('rejects same origin and destination', () => {
    expect(
      validateSearchDates({
        origin: 'GRU',
        destination: 'gru',
        departureDate: '2026-12-10',
        returnDate: '2026-12-15',
        now: noonSp,
      }),
    ).toBe('same_origin_destination');
  });

  it('rejects outbound before today in America Sao Paulo', () => {
    const lateNight = new Date('2026-12-03T02:30:00.000Z');
    expect(
      validateSearchDates({
        origin: 'GRU',
        destination: 'GIG',
        departureDate: '2026-12-01',
        returnDate: '2026-12-10',
        now: lateNight,
      }),
    ).toBe('departure_in_past');
  });

  it('accepts departure still today in America Sao Paulo after UTC rolled over', () => {
    // hazard: at 02:30Z UTC is already Dec 3, but Sao Paulo is still Dec 2.
    const lateNight = new Date('2026-12-03T02:30:00.000Z');
    expect(
      validateSearchDates({
        origin: 'GRU',
        destination: 'GIG',
        departureDate: '2026-12-02',
        returnDate: '2026-12-10',
        now: lateNight,
      }),
    ).toBeNull();
  });

  it('rejects return before outbound', () => {
    expect(
      validateSearchDates({
        origin: 'GRU',
        destination: 'GIG',
        departureDate: '2026-12-20',
        returnDate: '2026-12-10',
        now: noonSp,
      }),
    ).toBe('return_before_departure');
  });

  it('accepts valid round trip on or after today', () => {
    expect(
      validateSearchDates({
        origin: 'GRU',
        destination: 'GIG',
        departureDate: '2026-12-02',
        returnDate: '2026-12-09',
        now: noonSp,
      }),
    ).toBeNull();
  });
});
