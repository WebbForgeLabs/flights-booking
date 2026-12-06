import type { CatalogOffer } from '@zephyr/domain';
import { CatalogProvider } from './catalog-provider.js';
import type { FlightProvider, FlightSearchInput, FlightSearchResult } from './provider.js';

type DuffelFetch = typeof fetch;

/**
 * Duffel test mode. Any failure falls back to catalog (BUSCA-06).
 */
export class DuffelProvider implements FlightProvider {
  private readonly fallback = new CatalogProvider();

  constructor(
    private readonly token: string,
    private readonly fetchImpl: DuffelFetch = fetch,
  ) {}

  async search(input: FlightSearchInput): Promise<FlightSearchResult> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15_000);
      const res = await this.fetchImpl('https://api.duffel.com/air/offer_requests', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Duffel-Version': 'v2',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          data: {
            slices: [
              {
                origin: input.origin,
                destination: input.destination,
                departure_date: input.departureDate,
              },
              {
                origin: input.destination,
                destination: input.origin,
                departure_date: input.returnDate,
              },
            ],
            passengers: [{ type: 'adult' }],
            cabin_class: 'economy',
          },
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return this.fallback.search(input);
      const json = (await res.json()) as {
        data?: { offers?: unknown[] };
      };
      const offers = mapDuffelOffers(json.data?.offers ?? [], input);
      if (offers.length === 0) return this.fallback.search(input);
      return { source: 'duffel', offers };
    } catch {
      return this.fallback.search(input);
    }
  }
}

function mapDuffelOffers(offers: unknown[], input: FlightSearchInput): CatalogOffer[] {
  const out: CatalogOffer[] = [];
  for (const raw of offers.slice(0, 10)) {
    const o = raw as {
      id?: string;
      total_amount?: string;
      slices?: Array<{
        duration?: string;
        segments?: Array<{
          originating_airport_iata_code?: string;
          destination_airport_iata_code?: string;
          departing_at?: string;
          arriving_at?: string;
          marketing_carrier?: { name?: string; iata_code?: string };
        }>;
      }>;
    };
    if (!o.id || !o.total_amount || !o.slices?.length) continue;
    const priceCents = Math.round(Number(o.total_amount) * 100);
    if (!Number.isFinite(priceCents) || priceCents <= 0) continue;
    const segments = o.slices.slice(0, 2).map((slice, idx) => {
      const segs = slice.segments ?? [];
      const first = segs[0];
      const last = segs[segs.length - 1] ?? first;
      const direction = idx === 0 ? ('outbound' as const) : ('return' as const);
      return {
        direction,
        origin:
          first?.originating_airport_iata_code ??
          (direction === 'outbound' ? input.origin : input.destination),
        destination:
          last?.destination_airport_iata_code ??
          (direction === 'outbound' ? input.destination : input.origin),
        date: (first?.departing_at ?? input.departureDate).slice(0, 10),
        departure: (first?.departing_at ?? '08:00').slice(11, 16) || '08:00',
        arrival: (last?.arriving_at ?? '10:00').slice(11, 16) || '10:00',
        durationMin: 90,
        airline:
          first?.marketing_carrier?.name ??
          first?.marketing_carrier?.iata_code ??
          'Duffel Airways',
        stops: Math.max(0, segs.length - 1),
      };
    });
    if (segments.length < 2) continue;
    out.push({ id: o.id, priceCents, currency: 'BRL', segments });
  }
  return out;
}

export function createFlightProvider(env: NodeJS.ProcessEnv = process.env): FlightProvider {
  const token = env.DUFFEL_API_TOKEN?.trim();
  if (token) return new DuffelProvider(token);
  return new CatalogProvider();
}
