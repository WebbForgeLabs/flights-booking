import { describe, expect, it } from 'vitest';
import { cardLast4, validateCard } from '../src/card.js';

describe('card — Luhn, expiry, CVV (PAG-03)', () => {
  const now = new Date('2026-12-02T15:00:00.000Z');

  it('accepts Visa test approve number with future expiry', () => {
    expect(
      validateCard({
        number: '4242424242424242',
        month: 12,
        year: 30,
        cvv: '123',
        now,
      }),
    ).toBeNull();
  });

  it('rejects Luhn failure', () => {
    expect(
      validateCard({
        number: '4242424242424241',
        month: 12,
        year: 30,
        cvv: '123',
        now,
      }),
    ).toBe('luhn');
  });

  it('rejects past expiry', () => {
    expect(
      validateCard({
        number: '4242424242424242',
        month: 1,
        year: 20,
        cvv: '123',
        now,
      }),
    ).toBe('expiry');
  });

  it('rejects non-3-digit CVV', () => {
    expect(
      validateCard({
        number: '4242424242424242',
        month: 12,
        year: 30,
        cvv: '12',
        now,
      }),
    ).toBe('cvv');
  });

  it('exposes only last4', () => {
    expect(cardLast4('4242424242424242')).toBe('4242');
  });
});
