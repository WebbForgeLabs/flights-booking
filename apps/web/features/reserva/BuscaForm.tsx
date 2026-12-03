'use client';

import { useActionState, useState } from 'react';
import { criarBuscaAction, type BuscaFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';

function ymdLocal(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultIda(): string {
  return ymdLocal(7);
}

function defaultVolta(): string {
  return ymdLocal(14);
}

export function BuscaForm() {
  const [state, formAction, pending] = useActionState<BuscaFormState, FormData>(
    criarBuscaAction,
    null
  );
  const [origem, setOrigem] = useState('GRU');
  const [destino, setDestino] = useState('GIG');
  const [ida, setIda] = useState(defaultIda);
  const [volta, setVolta] = useState(defaultVolta);

  return (
    <form className="panel" action={formAction} style={{ display: 'grid', gap: '0.9rem' }}>
      <h1 style={{ margin: 0 }}>Busca de voos</h1>
      <p className="muted" style={{ margin: 0 }}>
        Ida e volta para 1 adulto. Valores em BRL.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <label>
          Origem (IATA)
          <input
            name="origem"
            value={origem}
            onChange={(e) => setOrigem(e.target.value.toUpperCase())}
            maxLength={3}
            required
          />
        </label>
        <label>
          Destino (IATA)
          <input
            name="destino"
            value={destino}
            onChange={(e) => setDestino(e.target.value.toUpperCase())}
            maxLength={3}
            required
          />
        </label>
        <label>
          Ida
          <input name="ida" type="date" value={ida} onChange={(e) => setIda(e.target.value)} required />
        </label>
        <label>
          Volta
          <input
            name="volta"
            type="date"
            value={volta}
            onChange={(e) => setVolta(e.target.value)}
            required
          />
        </label>
      </div>
      {state?.error ? <FunnelStatus kind="error">{state.error}</FunnelStatus> : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Buscando…' : 'Buscar'}
      </button>
    </form>
  );
}
