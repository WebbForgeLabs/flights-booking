'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { createReservationAction, invokeApi, type CheckoutFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { StepPending } from './FunnelTransition';
import { formatBRL } from './format';
import type { Offer } from '@zephyr/api-contracts';

export function CheckoutForm({ selectionId }: { selectionId: string }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<CheckoutFormState, FormData>(
    createReservationAction,
    null,
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [month, setMonth] = useState('12');
  const [year, setYear] = useState('30');
  const [cvv, setCvv] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/selections/${selectionId}`);
        if (!res.ok) {
          if (!cancelled) setLoadError('Selection not found.');
          return;
        }
        const json = res.json as { offer: Offer };
        if (!cancelled) setOffer(json.offer);
      } catch {
        if (!cancelled) setLoadError('Could not load checkout. Try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectionId]);

  if (!offer && !loadError) return <FunnelStatus kind="loading">Loading…</FunnelStatus>;
  if (loadError && !offer) return <FunnelStatus kind="error">{loadError}</FunnelStatus>;

  return (
    <form className="panel" action={formAction} style={{ display: 'grid', gap: '0.85rem' }}>
      <StepPending />
      <h1 style={{ margin: 0 }}>Checkout</h1>
      <input type="hidden" name="selectionId" value={selectionId} />
      {offer ? (
        <p className="muted" style={{ margin: 0 }}>
          Amount due: <strong>{formatBRL(offer.priceCents)}</strong> (offer price)
        </p>
      ) : null}
      <label>
        Traveler name
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label>
        Card number
        <input
          name="number"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          required
          inputMode="numeric"
        />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
        <label>
          Month
          <input name="month" value={month} onChange={(e) => setMonth(e.target.value)} required />
        </label>
        <label>
          Year (YY)
          <input name="year" value={year} onChange={(e) => setYear(e.target.value)} required />
        </label>
        <label>
          CVV
          <input name="cvv" value={cvv} onChange={(e) => setCvv(e.target.value)} required />
        </label>
      </div>
      {state?.error ? <FunnelStatus kind="error">{state.error}</FunnelStatus> : null}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link className="btn secondary" href={`/review/${selectionId}`}>
          Back
        </Link>
        <button type="submit" disabled={pending}>
          {pending ? 'Processing…' : 'Pay and book'}
        </button>
      </div>
    </form>
  );
}
