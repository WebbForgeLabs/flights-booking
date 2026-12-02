import { cartaoFinal } from '@zephyr/domain';
import type { ChargeInput, ChargeResult, PaymentPort } from './port.js';

const APPROVE = '4242424242424242';
const DECLINE = '4000000000000002';

/**
 * Fictitious card adapter (AD-004 / AD-005).
 * invariant: PAN and CVV are never returned; only last4.
 */
export class FakePaymentAdapter implements PaymentPort {
  async charge(input: ChargeInput): Promise<ChargeResult> {
    const pan = input.pan.replace(/\D/g, '');
    const last4 = cartaoFinal(pan);
    if (pan === APPROVE) return { status: 'approved', last4 };
    if (pan === DECLINE) return { status: 'declined', last4 };
    return { status: 'declined', last4 };
  }
}
