'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { apiFetch } from '../../lib/api';
import { FunnelStatus } from './FunnelStatus';
import type { BuscaResult } from './types';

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
  const router = useRouter();
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [origem, setOrigem] = useState('GRU');
  const [destino, setDestino] = useState('GIG');
  const [ida, setIda] = useState(defaultIda);
  const [volta, setVolta] = useState(defaultVolta);

  // why: first POST needs fz_csrf from the API; a GET /health seeds the readable cookie via BFF.
  useEffect(() => {
    void apiFetch('/health');
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    start(async () => {
      try {
        const res = await apiFetch('/buscas', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ origem, destino, ida, volta }),
        });
        if (!res.ok) {
          setErro('Não foi possível buscar voos. Confira origem, destino e datas.');
          return;
        }
        const data = (await res.json()) as BuscaResult;
        router.push(`/voos?buscaId=${encodeURIComponent(data.id)}`);
      } catch {
        setErro('Não foi possível buscar voos. Tente de novo.');
      }
    });
  }

  return (
    <form className="panel" onSubmit={onSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
      <h1 style={{ margin: 0 }}>Busca de voos</h1>
      <p className="muted" style={{ margin: 0 }}>
        Ida e volta para 1 adulto. Valores em BRL.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <label>
          Origem (IATA)
          <input value={origem} onChange={(e) => setOrigem(e.target.value.toUpperCase())} maxLength={3} required />
        </label>
        <label>
          Destino (IATA)
          <input value={destino} onChange={(e) => setDestino(e.target.value.toUpperCase())} maxLength={3} required />
        </label>
        <label>
          Ida
          <input type="date" value={ida} onChange={(e) => setIda(e.target.value)} required />
        </label>
        <label>
          Volta
          <input type="date" value={volta} onChange={(e) => setVolta(e.target.value)} required />
        </label>
      </div>
      {erro ? <FunnelStatus kind="error">{erro}</FunnelStatus> : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Buscando…' : 'Buscar'}
      </button>
    </form>
  );
}
