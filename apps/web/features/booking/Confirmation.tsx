'use client';

import { useEffect, useState } from 'react';
import { invokeApi } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { formatBRL } from './format';
import { OfferCard } from './OfferCard';
import type { ReservationDetail } from '@zephyr/api-contracts';

export function Confirmation({ reservationId }: { reservationId: string }) {
  const [data, setData] = useState<ReservationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/reservations/${reservationId}`);
        if (!res.ok) {
          if (!cancelled) setError('Reservation not found.');
          return;
        }
        if (!cancelled) setData(res.json as ReservationDetail);
      } catch {
        if (!cancelled) setError('Could not load confirmation. Try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reservationId]);

  if (error) return <FunnelStatus kind="error">{error}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Loading…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Reservation confirmed</h1>
      <p className="ok" style={{ fontSize: '1.25rem', margin: 0 }}>
        Code: <strong>{data.reservationId}</strong>
      </p>
      <div className="panel">
        <p style={{ margin: '0 0 0.35rem' }}>Traveler: {data.traveler.name}</p>
        <p style={{ margin: '0 0 0.35rem' }}>Email: {data.traveler.email}</p>
        <p style={{ margin: '0 0 0.35rem' }}>Total: {formatBRL(data.totalCents)}</p>
        <p style={{ margin: 0 }}>Card ending: •••• {data.cardLast4}</p>
      </div>
      {data.offer ? <OfferCard offer={data.offer} /> : null}
    </div>
  );
}
