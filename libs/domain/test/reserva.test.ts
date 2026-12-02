import { describe, expect, it } from 'vitest';
import { gerarReservationId, reservationIdValido } from '../src/reserva.js';

describe('reserva — formato FZ- (PAG-01)', () => {
  it('generates FZ- plus 8 alphabet chars', () => {
    let i = 0;
    const id = gerarReservationId(() => {
      i += 1;
      return (i % 10) / 10;
    });
    expect(reservationIdValido(id)).toBe(true);
    expect(id.startsWith('FZ-')).toBe(true);
    expect(id.length).toBe(11);
  });

  it('rejects malformed ids', () => {
    expect(reservationIdValido('FZ-ABC')).toBe(false);
    expect(reservationIdValido('XX-ABCDEFGH')).toBe(false);
    expect(reservationIdValido('FZ-ABCDEFG1')).toBe(false); // 1 not in alphabet
  });
});
