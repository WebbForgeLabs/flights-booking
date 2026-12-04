import { randomUUID } from 'node:crypto';
import type { Store } from './store.js';
import type {
  NewReservationInput,
  NewSearchInput,
  OfferRecord,
  ReservationRecord,
  SearchRecord,
  SelectionRecord,
  SegmentRecord,
} from './types.js';

export class MemoryStore implements Store {
  private searches = new Map<string, SearchRecord>();
  private offers = new Map<string, OfferRecord>();
  private selections = new Map<string, SelectionRecord>();
  private reservations = new Map<string, ReservationRecord>();

  async ping(): Promise<boolean> {
    return true;
  }

  async createSearch(input: NewSearchInput): Promise<SearchRecord> {
    const offers: OfferRecord[] = input.offers.map((o) => {
      const segments: SegmentRecord[] = o.segments.map((t) => ({
        id: t.id ?? randomUUID(),
        direction: t.direction,
        origin: t.origin,
        destination: t.destination,
        date: t.date,
        departure: t.departure,
        arrival: t.arrival,
        durationMin: t.durationMin,
        airline: t.airline,
        stops: t.stops,
      }));
      const offer: OfferRecord = {
        id: o.id,
        searchId: input.id,
        priceCents: o.priceCents,
        currency: 'BRL',
        segments,
      };
      this.offers.set(offer.id, offer);
      return offer;
    });
    const search: SearchRecord = {
      id: input.id,
      origin: input.origin,
      destination: input.destination,
      departureDate: input.departureDate,
      returnDate: input.returnDate,
      source: input.source,
      createdAt: new Date(),
      offers,
    };
    this.searches.set(search.id, search);
    return structuredClone(search);
  }

  async getSearch(id: string): Promise<SearchRecord | null> {
    const b = this.searches.get(id);
    return b ? structuredClone(b) : null;
  }

  async getOffer(id: string): Promise<OfferRecord | null> {
    const o = this.offers.get(id);
    return o ? structuredClone(o) : null;
  }

  async createSelection(id: string, offerId: string): Promise<SelectionRecord | null> {
    const offer = this.offers.get(offerId);
    if (!offer) return null;
    const selection: SelectionRecord = {
      id,
      offerId,
      offer: structuredClone(offer),
      createdAt: new Date(),
    };
    this.selections.set(id, selection);
    return structuredClone(selection);
  }

  async getSelection(id: string): Promise<SelectionRecord | null> {
    const s = this.selections.get(id);
    return s ? structuredClone(s) : null;
  }

  async createReservation(input: NewReservationInput): Promise<ReservationRecord> {
    const reservation: ReservationRecord = {
      reservationId: input.reservationId,
      selectionId: input.selectionId,
      totalCents: input.totalCents,
      travelerName: input.travelerName,
      travelerEmail: input.travelerEmail,
      cardLast4: input.cardLast4,
      createdAt: new Date(),
    };
    this.reservations.set(reservation.reservationId, reservation);
    return structuredClone(reservation);
  }

  async getReservation(reservationId: string): Promise<ReservationRecord | null> {
    const r = this.reservations.get(reservationId);
    return r ? structuredClone(r) : null;
  }
}
