'use client';

import { useActionState, useState } from 'react';
import { createSearchAction, type SearchFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';

function ymdLocal(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultDeparture(): string {
  return ymdLocal(7);
}

function defaultReturn(): string {
  return ymdLocal(14);
}

export function SearchForm() {
  const [state, formAction, pending] = useActionState<SearchFormState, FormData>(
    createSearchAction,
    null,
  );
  const [origin, setOrigin] = useState('GRU');
  const [destination, setDestination] = useState('GIG');
  const [departureDate, setDepartureDate] = useState(defaultDeparture);
  const [returnDate, setReturnDate] = useState(defaultReturn);

  return (
    <form className="panel" action={formAction} style={{ display: 'grid', gap: '0.9rem' }}>
      <h1 style={{ margin: 0 }}>Flight search</h1>
      <p className="muted" style={{ margin: 0 }}>
        Round trip for 1 adult. Prices in BRL.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <label>
          Origin (IATA)
          <input
            name="origin"
            value={origin}
            onChange={(e) => setOrigin(e.target.value.toUpperCase())}
            maxLength={3}
            required
          />
        </label>
        <label>
          Destination (IATA)
          <input
            name="destination"
            value={destination}
            onChange={(e) => setDestination(e.target.value.toUpperCase())}
            maxLength={3}
            required
          />
        </label>
        <label>
          Depart
          <input
            name="departureDate"
            type="date"
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
            required
          />
        </label>
        <label>
          Return
          <input
            name="returnDate"
            type="date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            required
          />
        </label>
      </div>
      {state?.error ? <FunnelStatus kind="error">{state.error}</FunnelStatus> : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Searching…' : 'Search'}
      </button>
    </form>
  );
}
