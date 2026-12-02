export type TrechoCatalogo = {
  sentido: 'ida' | 'volta';
  origem: string;
  destino: string;
  data: string;
  partida: string;
  chegada: string;
  duracaoMin: number;
  companhia: string;
  paradas: number;
};

export type OfertaCatalogo = {
  id: string;
  precoCentavos: number;
  moeda: 'BRL';
  trechos: TrechoCatalogo[];
};

function hashSeed(origem: string, destino: string, ida: string, volta: string): number {
  const s = `${origem}|${destino}|${ida}|${volta}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick<T>(seed: number, items: readonly T[]): T {
  return items[seed % items.length]!;
}

const COMPANHIAS = ['Azul', 'LATAM', 'GOL', 'Voepass'] as const;

function trecho(
  sentido: 'ida' | 'volta',
  origem: string,
  destino: string,
  data: string,
  seed: number
): TrechoCatalogo {
  const hora = 6 + (seed % 12);
  const duracaoMin = 60 + (seed % 180);
  const partida = `${String(hora).padStart(2, '0')}:00`;
  const chegadaH = hora + Math.floor(duracaoMin / 60);
  const chegada = `${String(chegadaH % 24).padStart(2, '0')}:${String(duracaoMin % 60).padStart(2, '0')}`;
  return {
    sentido,
    origem,
    destino,
    data,
    partida,
    chegada,
    duracaoMin,
    companhia: pick(seed, COMPANHIAS),
    paradas: seed % 3 === 0 ? 1 : 0,
  };
}

/**
 * Deterministic catalog offers. BUSCA-05: never empty for any IATA pair.
 */
export function gerarOfertasCatalogo(input: {
  origem: string;
  destino: string;
  ida: string;
  volta: string;
}): OfertaCatalogo[] {
  const o = input.origem.trim().toUpperCase();
  const d = input.destino.trim().toUpperCase();
  const base = hashSeed(o, d, input.ida, input.volta);
  const ofertas: OfertaCatalogo[] = [];
  for (let i = 0; i < 3; i += 1) {
    const seed = base + i * 97;
    const precoCentavos = 35000 + (seed % 250000);
    ofertas.push({
      id: `cat-${o}${d}-${i + 1}`,
      precoCentavos,
      moeda: 'BRL',
      trechos: [
        trecho('ida', o, d, input.ida, seed),
        trecho('volta', d, o, input.volta, seed + 13),
      ],
    });
  }
  return ofertas;
}
