const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Civil date in America/Sao_Paulo — never `toISOString().slice(0, 10)`. */
export function hojeSaoPaulo(now: Date): string {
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

export function dataIsoValida(value: string): boolean {
  if (!DATA_ISO.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export type MotivoDatasBusca =
  | 'origem_destino_iguais'
  | 'ida_passada'
  | 'volta_antes_ida'
  | 'data_invalida';

export function validarDatasBusca(input: {
  origem: string;
  destino: string;
  ida: string;
  volta: string;
  now: Date;
}): MotivoDatasBusca | null {
  if (input.origem.trim().toUpperCase() === input.destino.trim().toUpperCase()) {
    return 'origem_destino_iguais';
  }
  if (!dataIsoValida(input.ida) || !dataIsoValida(input.volta)) return 'data_invalida';
  const hoje = hojeSaoPaulo(input.now);
  if (input.ida < hoje) return 'ida_passada';
  if (input.volta < input.ida) return 'volta_antes_ida';
  return null;
}
