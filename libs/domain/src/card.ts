export type CardIssue = 'luhn' | 'expiry' | 'cvv';

/** Luhn check on digit-only PAN. */
export function isValidLuhn(pan: string): boolean {
  const digits = pan.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/** Expiry MM/YY must be current month or later in America/Sao_Paulo. */
export function expiryIsCurrentOrFuture(month: number, year2: number, now: Date): boolean {
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(year2) || year2 < 0 || year2 > 99) return false;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const yNow = Number(parts.find((p) => p.type === 'year')!.value);
  const mNow = Number(parts.find((p) => p.type === 'month')!.value);
  const yExp = 2000 + year2;
  if (yExp > yNow) return true;
  if (yExp < yNow) return false;
  return month >= mNow;
}

export function isValidCvv(cvv: string): boolean {
  return /^\d{3}$/.test(cvv);
}

export function validateCard(input: {
  number: string;
  month: number;
  year: number;
  cvv: string;
  now: Date;
}): CardIssue | null {
  if (!isValidLuhn(input.number)) return 'luhn';
  if (!expiryIsCurrentOrFuture(input.month, input.year, input.now)) return 'expiry';
  if (!isValidCvv(input.cvv)) return 'cvv';
  return null;
}

export function cardLast4(pan: string): string {
  const digits = pan.replace(/\D/g, '');
  return digits.slice(-4);
}
