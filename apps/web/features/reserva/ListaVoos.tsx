'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { criarSelecaoAction, invokeApi, type SelecaoFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { OfertaCard } from './OfertaCard';
import type { BuscaResult } from './types';

export function ListaVoos({ buscaId }: { buscaId: string }) {
  const [data, setData] = useState<BuscaResult | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<SelecaoFormState, FormData>(
    criarSelecaoAction,
    null
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/buscas/${buscaId}`);
        if (!res.ok) {
          if (!cancelled) setErro('Busca não encontrada.');
          return;
        }
        if (!cancelled) setData(res.json as BuscaResult);
      } catch {
        if (!cancelled) setErro('Não foi possível carregar as ofertas. Tente de novo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [buscaId]);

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
      {state?.error || erro ? (
        <FunnelStatus kind="error">{state?.error ?? erro}</FunnelStatus>
      ) : null}
      {pending ? <FunnelStatus kind="loading">Selecionando oferta…</FunnelStatus> : null}
      {data.ofertas.map((o) => (
        <OfertaCard
          key={o.id}
          oferta={o}
          action={
            <form action={formAction}>
              <input type="hidden" name="ofertaId" value={o.id} />
              <button type="submit" disabled={pending}>
                Escolher
              </button>
            </form>
          }
        />
      ))}
    </div>
  );
}
