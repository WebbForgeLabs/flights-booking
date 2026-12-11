'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { createSelectionAction, invokeApi, type SelectionFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { StepPending } from './FunnelTransition';
import { OfferCard } from './OfferCard';
import type { SearchResult } from '@zephyr/api-contracts';

export function FlightList({ searchId }: { searchId: string }) {
  const [data, setData] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<SelectionFormState, FormData>(
    createSelectionAction,
    null,
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/searches/${searchId}`);
        if (!res.ok) {
          if (!cancelled) setError('Search not found.');
          return;
        }
        if (!cancelled) setData(res.json as SearchResult);
      } catch {
        if (!cancelled) setError('Could not load offers. Try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [searchId]);

  if (error && !data) return <FunnelStatus kind="error">{error}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Loading…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Offers</h1>
        <Link className="btn secondary" href="/">
          New search
        </Link>
      </div>
      {data.source === 'catalog' ? (
        <p className="notice">Demo results from the local catalog.</p>
      ) : null}
      {state?.error || error ? (
        <FunnelStatus kind="error">{state?.error ?? error}</FunnelStatus>
      ) : null}
      {pending ? <FunnelStatus kind="loading">Selecting offer…</FunnelStatus> : null}
      {data.offers.map((o) => (
        <OfferCard
          key={o.id}
          offer={o}
          action={
            <form action={formAction}>
              <StepPending />
              <input type="hidden" name="offerId" value={o.id} />
              <button type="submit" disabled={pending}>
                Choose
              </button>
            </form>
          }
        />
      ))}
    </div>
  );
}
