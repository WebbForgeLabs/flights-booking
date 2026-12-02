'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { FunnelStatus } from './FunnelStatus';
import { OfertaCard } from './OfertaCard';
import type { Oferta } from './types';

type SelecaoView = {
  id: string;
  buscaId: string;
  oferta: Oferta;
};

export function RevisaoPainel({ selecaoId }: { selecaoId: string }) {
  const [data, setData] = useState<SelecaoView | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/selecoes/${selecaoId}`);
        if (!res.ok) {
          if (!cancelled) setErro('Seleção não encontrada.');
          return;
        }
        const json = (await res.json()) as SelecaoView;
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setErro('Não foi possível carregar a revisão. Tente de novo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selecaoId]);

  if (erro) return <FunnelStatus kind="error">{erro}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Carregando…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Revisão</h1>
      <OfertaCard oferta={data.oferta} />
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link
          className="btn secondary"
          href={`/voos?buscaId=${encodeURIComponent(data.buscaId)}`}
        >
          Voltar
        </Link>
        <Link className="btn" href={`/checkout/${selecaoId}`}>
          Prosseguir
        </Link>
      </div>
    </div>
  );
}
