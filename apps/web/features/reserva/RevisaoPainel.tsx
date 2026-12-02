'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { OfertaCard } from './OfertaCard';
import type { Oferta } from './types';

export function RevisaoPainel({ selecaoId }: { selecaoId: string }) {
  const router = useRouter();
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiFetch(`/selecoes/${selecaoId}`);
      if (!res.ok) {
        if (!cancelled) setErro('Seleção não encontrada.');
        return;
      }
      const json = (await res.json()) as { oferta: Oferta };
      if (!cancelled) setOferta(json.oferta);
    })();
    return () => {
      cancelled = true;
    };
  }, [selecaoId]);

  if (erro) return <p className="erro">{erro}</p>;
  if (!oferta) return <p className="muted">Carregando revisão…</p>;

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <h1 style={{ margin: 0 }}>Revisão</h1>
      <OfertaCard oferta={oferta} />
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="button" className="secondary" onClick={() => router.back()}>
          Voltar
        </button>
        <Link className="btn" href={`/checkout/${selecaoId}`}>
          Prosseguir
        </Link>
      </div>
    </div>
  );
}
