import { formatBRL, formatDuration } from './format';
import type { Offer } from '@zephyr/api-contracts';

export function OfferCard({
  offer,
  action,
}: {
  offer: Offer;
  action?: React.ReactNode;
}) {
  const outbound = offer.segments.find((t) => t.direction === 'outbound');
  const ret = offer.segments.find((t) => t.direction === 'return');
  return (
    <article className="panel" style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <strong>{outbound?.airline ?? 'Airline'}</strong>
        <strong>{formatBRL(offer.priceCents)}</strong>
      </div>
      {outbound ? (
        <p style={{ margin: 0 }}>
          Outbound {outbound.origin}→{outbound.destination} · {outbound.date} · {outbound.departure}–
          {outbound.arrival} · {formatDuration(outbound.durationMin)} ·{' '}
          {outbound.stops === 0 ? 'nonstop' : `${outbound.stops} stop(s)`}
        </p>
      ) : null}
      {ret ? (
        <p style={{ margin: 0 }}>
          Return {ret.origin}→{ret.destination} · {ret.date} · {ret.departure}–{ret.arrival} ·{' '}
          {formatDuration(ret.durationMin)} ·{' '}
          {ret.stops === 0 ? 'nonstop' : `${ret.stops} stop(s)`}
        </p>
      ) : null}
      {action}
    </article>
  );
}
