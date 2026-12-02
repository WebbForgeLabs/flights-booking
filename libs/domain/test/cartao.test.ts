import { describe, expect, it } from 'vitest';
import { cartaoFinal, validarCartao } from '../src/cartao.js';

describe('cartao — Luhn, validade, CVV (PAG-03)', () => {
  const now = new Date('2026-12-02T15:00:00.000Z');

  it('accepts Visa test approve number with future expiry', () => {
    expect(
      validarCartao({
        numero: '4242424242424242',
        mes: 12,
        ano: 30,
        cvv: '123',
        now,
      })
    ).toBeNull();
  });

  it('rejects Luhn failure', () => {
    expect(
      validarCartao({
        numero: '4242424242424241',
        mes: 12,
        ano: 30,
        cvv: '123',
        now,
      })
    ).toBe('luhn');
  });

  it('rejects past expiry', () => {
    expect(
      validarCartao({
        numero: '4242424242424242',
        mes: 1,
        ano: 20,
        cvv: '123',
        now,
      })
    ).toBe('validade');
  });

  it('rejects non-3-digit CVV', () => {
    expect(
      validarCartao({
        numero: '4242424242424242',
        mes: 12,
        ano: 30,
        cvv: '12',
        now,
      })
    ).toBe('cvv');
  });

  it('exposes only last4', () => {
    expect(cartaoFinal('4242424242424242')).toBe('4242');
  });
});
