import { CSRF_COOKIE, CSRF_HEADER } from '../src/lib/constants.js';

export const CSRF = 'test-csrf-token-bbbbbbbbbbbb';

export function csrfHeaders(extra: Record<string, string> = {}) {
  return {
    cookie: `${CSRF_COOKIE}=${CSRF}`,
    [CSRF_HEADER]: CSRF,
    ...extra,
  };
}

export function futureDates(now = new Date('2026-12-02T15:00:00.000Z')) {
  return { now: () => now, departureDate: '2026-12-10', returnDate: '2026-12-15' };
}
