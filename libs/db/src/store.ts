import type {
  NewReservationInput,
  NewSearchInput,
  OfferRecord,
  ReservationRecord,
  SearchRecord,
  SelectionRecord,
} from './types.js';

export interface Store {
  ping(): Promise<boolean>;
  createSearch(input: NewSearchInput): Promise<SearchRecord>;
  getSearch(id: string): Promise<SearchRecord | null>;
  getOffer(id: string): Promise<OfferRecord | null>;
  createSelection(id: string, offerId: string): Promise<SelectionRecord | null>;
  getSelection(id: string): Promise<SelectionRecord | null>;
  createReservation(input: NewReservationInput): Promise<ReservationRecord>;
  getReservation(reservationId: string): Promise<ReservationRecord | null>;
}
