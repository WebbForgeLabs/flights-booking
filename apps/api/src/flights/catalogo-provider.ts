import { gerarOfertasCatalogo } from '@zephyr/domain';
import type { FlightProvider, FlightSearchInput, FlightSearchResult } from './provider.js';

export class CatalogoProvider implements FlightProvider {
  async buscar(input: FlightSearchInput): Promise<FlightSearchResult> {
    return {
      fonte: 'catalogo',
      ofertas: gerarOfertasCatalogo(input),
    };
  }
}
