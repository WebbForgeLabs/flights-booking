import type { OfferRecord, SegmentRecord } from '@zephyr/db';

function publicSegment(t: SegmentRecord) {
  return {
    direction: t.direction,
    origin: t.origin,
    destination: t.destination,
    date: t.date,
    departure: t.departure,
    arrival: t.arrival,
    durationMin: t.durationMin,
    airline: t.airline,
    stops: t.stops,
  };
}

export function publicOffer(o: OfferRecord) {
  return {
    id: o.id,
    priceCents: o.priceCents,
    currency: o.currency,
    segments: o.segments.map(publicSegment),
  };
}
