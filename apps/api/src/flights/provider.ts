import type { CatalogOffer } from '@zephyr/domain';
import type { FlightSource } from '@zephyr/db';

export type FlightSearchInput = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
};

export type FlightSearchResult = {
  source: FlightSource;
  offers: CatalogOffer[];
};

export interface FlightProvider {
  search(input: FlightSearchInput): Promise<FlightSearchResult>;
}
