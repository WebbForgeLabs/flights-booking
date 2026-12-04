import { generateCatalogOffers } from '@zephyr/domain';
import type { FlightProvider, FlightSearchInput, FlightSearchResult } from './provider.js';

export class CatalogProvider implements FlightProvider {
  async search(input: FlightSearchInput): Promise<FlightSearchResult> {
    return {
      source: 'catalog',
      offers: generateCatalogOffers(input),
    };
  }
}
