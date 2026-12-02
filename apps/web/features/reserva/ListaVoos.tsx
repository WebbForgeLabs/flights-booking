'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { apiFetch } from '../../lib/api';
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
      const res = await apiFetch(`/buscas/${buscaId}`);
      if (!res.ok) {
        if (!cancelled) setErro('Busca não encontrada.');
        return;
      }
      const json = (await res.json()) as BuscaResult;
      if (!cancelled) setData(json);
    })();
    return () => {
      cancelled = true;
    };
  }, [buscaId]);

  function escolher(ofertaId: string) {
    start(async () => {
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
    });
  }

  if (erro) return <p className="erro">{erro}</p>;
  if (!data) return <p className="muted">Carregando ofertas…</p>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Ofertas</h1>
      {data.fonte === 'catalogo' ? (
        <p className="aviso">Resultados demonstrativos do catálogo local.</p>
      ) : null}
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
