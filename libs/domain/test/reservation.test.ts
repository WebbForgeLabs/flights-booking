import { describe, expect, it } from 'vitest';
import { generateReservationId, isValidReservationId } from '../src/reservation.js';

describe('reservation — FZ- format (PAG-01)', () => {
  it('generates FZ- plus 8 alphabet chars', () => {
    let i = 0;
    const id = generateReservationId(() => {
      i += 1;
      return (i % 10) / 10;
    });
    expect(isValidReservationId(id)).toBe(true);
    expect(id.startsWith('FZ-')).toBe(true);
    expect(id.length).toBe(11);
  });

  it('rejects malformed ids', () => {
    expect(isValidReservationId('FZ-ABC')).toBe(false);
    expect(isValidReservationId('XX-ABCDEFGH')).toBe(false);
    expect(isValidReservationId('FZ-ABCDEFG1')).toBe(false); // 1 not in alphabet
  });
});
