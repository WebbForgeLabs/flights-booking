import type { OfertaCatalogo } from '@zephyr/domain';
import type { FonteVoos } from '@zephyr/db';

export type FlightSearchInput = {
  origem: string;
  destino: string;
  ida: string;
  volta: string;
};

export type FlightSearchResult = {
  fonte: FonteVoos;
  ofertas: OfertaCatalogo[];
};

export interface FlightProvider {
  buscar(input: FlightSearchInput): Promise<FlightSearchResult>;
}
