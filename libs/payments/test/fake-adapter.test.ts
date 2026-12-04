import { describe, expect, it } from 'vitest';
import { FakePaymentAdapter } from '../src/fake-adapter.js';

describe('FakePaymentAdapter', () => {
  const pay = new FakePaymentAdapter();

  it('approves 4242… and returns only last4', async () => {
    const r = await pay.charge({
      pan: '4242424242424242',
      cvv: '123',
      month: 12,
      year: 30,
      amountCents: 10000,
    });
    expect(r).toEqual({ status: 'approved', last4: '4242' });
    expect(JSON.stringify(r)).not.toMatch(/4242424242424242/);
    expect(JSON.stringify(r)).not.toMatch(/123/);
  });

  it('declines 4000…0002', async () => {
    const r = await pay.charge({
      pan: '4000000000000002',
      cvv: '123',
      month: 12,
      year: 30,
      amountCents: 10000,
    });
    expect(r.status).toBe('declined');
  });
});
