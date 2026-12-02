'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { apiFetch } from '../../lib/api';
import { FunnelStatus } from './FunnelStatus';
import { OfertaCard } from './OfertaCard';
import type { BuscaResult } from './types';

export function ListaVoos({ buscaId }: { buscaId: string }) {
  const router = useRouter();
  const [data, setData] = useState<BuscaResult | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/buscas/${buscaId}`);
        if (!res.ok) {
          if (!cancelled) setErro('Busca não encontrada.');
          return;
        }
        const json = (await res.json()) as BuscaResult;
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setErro('Não foi possível carregar as ofertas. Tente de novo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [buscaId]);

  function escolher(ofertaId: string) {
    setErro(null);
    start(async () => {
      try {
        const res = await apiFetch('/selecoes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ofertaId }),
        });
        if (!res.ok) {
          setErro('Não foi possível selecionar esta oferta.');
          return;
        }
        const json = (await res.json()) as { id: string };
        router.push(`/revisao/${json.id}`);
      } catch {
        setErro('Não foi possível selecionar esta oferta. Tente de novo.');
      }
    });
  }

  if (erro && !data) return <FunnelStatus kind="error">{erro}</FunnelStatus>;
  if (!data) return <FunnelStatus kind="loading">Carregando…</FunnelStatus>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0 }}>Ofertas</h1>
        <Link className="btn secondary" href="/">
          Nova busca
        </Link>
      </div>
      {data.fonte === 'catalogo' ? (
        <p className="aviso">Resultados demonstrativos do catálogo local.</p>
      ) : null}
      {erro ? <FunnelStatus kind="error">{erro}</FunnelStatus> : null}
      {pending ? <FunnelStatus kind="loading">Selecionando oferta…</FunnelStatus> : null}
      {data.ofertas.map((o) => (
        <OfertaCard
          key={o.id}
          oferta={o}
          action={
            <button type="button" disabled={pending} onClick={() => escolher(o.id)}>
              Escolher
            </button>
          }
        />
      ))}
    </div>
  );
}
