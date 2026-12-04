export type CatalogSegment = {
  direction: 'outbound' | 'return';
  origin: string;
  destination: string;
  date: string;
  departure: string;
  arrival: string;
  durationMin: number;
  airline: string;
  stops: number;
};

export type CatalogOffer = {
  id: string;
  priceCents: number;
  currency: 'BRL';
  segments: CatalogSegment[];
};

function hashSeed(
  origin: string,
  destination: string,
  departureDate: string,
  returnDate: string,
): number {
  const s = `${origin}|${destination}|${departureDate}|${returnDate}`;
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

const AIRLINES = ['Azul', 'LATAM', 'GOL', 'Voepass'] as const;

function segment(
  direction: 'outbound' | 'return',
  origin: string,
  destination: string,
  date: string,
  seed: number,
): CatalogSegment {
  const hour = 6 + (seed % 12);
  const durationMin = 60 + (seed % 180);
  const departure = `${String(hour).padStart(2, '0')}:00`;
  const arrivalH = hour + Math.floor(durationMin / 60);
  const arrival = `${String(arrivalH % 24).padStart(2, '0')}:${String(durationMin % 60).padStart(2, '0')}`;
  return {
    direction,
    origin,
    destination,
    date,
    departure,
    arrival,
    durationMin,
    airline: pick(seed, AIRLINES),
    stops: seed % 3 === 0 ? 1 : 0,
  };
}

/**
 * Deterministic catalog offers. BUSCA-05: never empty for any IATA pair.
 */
export function generateCatalogOffers(input: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
}): CatalogOffer[] {
  const o = input.origin.trim().toUpperCase();
  const d = input.destination.trim().toUpperCase();
  const base = hashSeed(o, d, input.departureDate, input.returnDate);
  const offers: CatalogOffer[] = [];
  for (let i = 0; i < 3; i += 1) {
    const seed = base + i * 97;
    const priceCents = 35000 + (seed % 250000);
    offers.push({
      id: `cat-${o}${d}-${i + 1}`,
      priceCents,
      currency: 'BRL',
      segments: [
        segment('outbound', o, d, input.departureDate, seed),
        segment('return', d, o, input.returnDate, seed + 13),
      ],
    });
  }
  return offers;
}
