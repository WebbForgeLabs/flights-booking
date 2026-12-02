export type MotivoCartao = 'luhn' | 'validade' | 'cvv';

/** Luhn check on digit-only PAN. */
export function luhnValido(pan: string): boolean {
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
export function validadeNoFuturo(mes: number, ano2: number, now: Date): boolean {
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) return false;
  if (!Number.isInteger(ano2) || ano2 < 0 || ano2 > 99) return false;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const yNow = Number(parts.find((p) => p.type === 'year')!.value);
  const mNow = Number(parts.find((p) => p.type === 'month')!.value);
  const yExp = 2000 + ano2;
  if (yExp > yNow) return true;
  if (yExp < yNow) return false;
  return mes >= mNow;
}

export function cvvValido(cvv: string): boolean {
  return /^\d{3}$/.test(cvv);
}

export function validarCartao(input: {
  numero: string;
  mes: number;
  ano: number;
  cvv: string;
  now: Date;
}): MotivoCartao | null {
  if (!luhnValido(input.numero)) return 'luhn';
  if (!validadeNoFuturo(input.mes, input.ano, input.now)) return 'validade';
  if (!cvvValido(input.cvv)) return 'cvv';
  return null;
}

export function cartaoFinal(pan: string): string {
  const digits = pan.replace(/\D/g, '');
  return digits.slice(-4);
}
