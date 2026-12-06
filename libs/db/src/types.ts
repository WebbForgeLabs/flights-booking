export type FlightSource = 'catalog' | 'duffel';

export type SegmentRecord = {
  id: string;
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

export type OfferRecord = {
  id: string;
  searchId: string;
  priceCents: number;
  currency: 'BRL';
  segments: SegmentRecord[];
};

export type SearchRecord = {
  id: string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  source: FlightSource;
  createdAt: Date;
  offers: OfferRecord[];
};

export type SelectionRecord = {
  id: string;
  offerId: string;
  offer: OfferRecord;
  createdAt: Date;
};

export type ReservationRecord = {
  reservationId: string;
  selectionId: string;
  totalCents: number;
  travelerName: string;
  travelerEmail: string;
  cardLast4: string;
  createdAt: Date;
};

export type NewSearchInput = {
  id: string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  source: FlightSource;
  offers: Array<{
    id: string;
    priceCents: number;
    segments: Array<Omit<SegmentRecord, 'id'> & { id?: string }>;
  }>;
};

export type NewReservationInput = {
  reservationId: string;
  selectionId: string;
  totalCents: number;
  travelerName: string;
  travelerEmail: string;
  cardLast4: string;
};
