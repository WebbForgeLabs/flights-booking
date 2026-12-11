'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { invokeApi } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { useFunnelTransition } from './FunnelTransition';
import { OfferCard } from './OfferCard';
import type { SelectionResponse } from '@zephyr/api-contracts';

export function ReviewPanel({ selectionId }: { selectionId: string }) {
  const { beginStep } = useFunnelTransition();
  const [data, setData] = useState<SelectionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/selections/${selectionId}`);
        if (!res.ok) {
          if (!cancelled) setError('Selection not found.');
          return;
        }
        if (!cancelled) setData(res.json as SelectionResponse);
      } catch {
        if (!cancelled) setError('Could not load review. Try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectionId]);

  if (error) return <FunnelStatus kind="error">{error}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Loading…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Review</h1>
      <OfferCard offer={data.offer} />
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link
          className="btn secondary"
          href={`/flights?searchId=${encodeURIComponent(data.searchId)}`}
        >
          Back
        </Link>
        <Link className="btn" href={`/checkout/${selectionId}`} onNavigate={beginStep}>
          Continue
        </Link>
      </div>
    </div>
  );
}
