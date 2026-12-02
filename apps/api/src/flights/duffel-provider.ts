import type { OfertaCatalogo } from '@zephyr/domain';
import { CatalogoProvider } from './catalogo-provider.js';
import type { FlightProvider, FlightSearchInput, FlightSearchResult } from './provider.js';

type DuffelFetch = typeof fetch;

/**
 * Duffel test mode. Any failure falls back to catalog (BUSCA-06).
 */
export class DuffelProvider implements FlightProvider {
  private readonly fallback = new CatalogoProvider();

  constructor(
    private readonly token: string,
    private readonly fetchImpl: DuffelFetch = fetch
  ) {}

  async buscar(input: FlightSearchInput): Promise<FlightSearchResult> {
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
                origin: input.origem,
                destination: input.destino,
                departure_date: input.ida,
              },
              {
                origin: input.destino,
                destination: input.origem,
                departure_date: input.volta,
              },
            ],
            passengers: [{ type: 'adult' }],
            cabin_class: 'economy',
          },
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return this.fallback.buscar(input);
      const json = (await res.json()) as {
        data?: { offers?: unknown[] };
      };
      const ofertas = mapDuffelOffers(json.data?.offers ?? [], input);
      if (ofertas.length === 0) return this.fallback.buscar(input);
      return { fonte: 'duffel', ofertas };
    } catch {
      return this.fallback.buscar(input);
    }
  }
}

function mapDuffelOffers(
  offers: unknown[],
  input: FlightSearchInput
): OfertaCatalogo[] {
  const out: OfertaCatalogo[] = [];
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
    const precoCentavos = Math.round(Number(o.total_amount) * 100);
    if (!Number.isFinite(precoCentavos) || precoCentavos <= 0) continue;
    const trechos = o.slices.slice(0, 2).map((slice, idx) => {
      const segs = slice.segments ?? [];
      const first = segs[0];
      const last = segs[segs.length - 1] ?? first;
      const sentido = idx === 0 ? ('ida' as const) : ('volta' as const);
      return {
        sentido,
        origem: first?.originating_airport_iata_code ?? (sentido === 'ida' ? input.origem : input.destino),
        destino: last?.destination_airport_iata_code ?? (sentido === 'ida' ? input.destino : input.origem),
        data: (first?.departing_at ?? input.ida).slice(0, 10),
        partida: (first?.departing_at ?? '08:00').slice(11, 16) || '08:00',
        chegada: (last?.arriving_at ?? '10:00').slice(11, 16) || '10:00',
        duracaoMin: 90,
        companhia: first?.marketing_carrier?.name ?? first?.marketing_carrier?.iata_code ?? 'Duffel Airways',
        paradas: Math.max(0, segs.length - 1),
      };
    });
    if (trechos.length < 2) continue;
    out.push({ id: o.id, precoCentavos, moeda: 'BRL', trechos });
  }
  return out;
}

export function createFlightProvider(env: NodeJS.ProcessEnv = process.env): FlightProvider {
  const token = env.DUFFEL_API_TOKEN?.trim();
  if (token) return new DuffelProvider(token);
  return new CatalogoProvider();
}
