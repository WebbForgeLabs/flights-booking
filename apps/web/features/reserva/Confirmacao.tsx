'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { FunnelStatus } from './FunnelStatus';
import { formatBRL } from './format';
import { OfertaCard } from './OfertaCard';
import type { Oferta } from './types';

type ReservaView = {
  reservationId: string;
  totalCentavos: number;
  cartaoFinal: string;
  viajante: { nome: string; email: string };
  oferta: Oferta | null;
};

export function Confirmacao({ reservationId }: { reservationId: string }) {
  const [data, setData] = useState<ReservaView | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/reservas/${reservationId}`);
        if (!res.ok) {
          if (!cancelled) setErro('Reserva não encontrada.');
          return;
        }
        const json = (await res.json()) as ReservaView;
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setErro('Não foi possível carregar a confirmação. Tente de novo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reservationId]);

  if (erro) return <FunnelStatus kind="error">{erro}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Carregando…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Reserva confirmada</h1>
      <p className="ok" style={{ fontSize: '1.25rem', margin: 0 }}>
        Código: <strong>{data.reservationId}</strong>
      </p>
      <div className="panel">
        <p style={{ margin: '0 0 0.35rem' }}>Viajante: {data.viajante.nome}</p>
        <p style={{ margin: '0 0 0.35rem' }}>E-mail: {data.viajante.email}</p>
        <p style={{ margin: '0 0 0.35rem' }}>Total: {formatBRL(data.totalCentavos)}</p>
        <p style={{ margin: 0 }}>Cartão final: •••• {data.cartaoFinal}</p>
      </div>
      {data.oferta ? <OfertaCard oferta={data.oferta} /> : null}
    </div>
  );
}
