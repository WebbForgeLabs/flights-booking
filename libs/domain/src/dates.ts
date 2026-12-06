const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Civil date in America/Sao_Paulo — never `toISOString().slice(0, 10)`. */
export function todaySaoPaulo(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')!.value;
  const m = parts.find((p) => p.type === 'month')!.value;
  const d = parts.find((p) => p.type === 'day')!.value;
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Calendar-day offset on an ISO date string — no runtime-local timezone. */
export function addCalendarDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export type SearchDateIssue =
  | 'same_origin_destination'
  | 'departure_in_past'
  | 'return_before_departure'
  | 'invalid_date';

export function validateSearchDates(input: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  now: Date;
}): SearchDateIssue | null {
  if (input.origin.trim().toUpperCase() === input.destination.trim().toUpperCase()) {
    return 'same_origin_destination';
  }
  if (!isValidIsoDate(input.departureDate) || !isValidIsoDate(input.returnDate)) {
    return 'invalid_date';
  }
  const today = todaySaoPaulo(input.now);
  if (input.departureDate < today) return 'departure_in_past';
  if (input.returnDate < input.departureDate) return 'return_before_departure';
  return null;
}
