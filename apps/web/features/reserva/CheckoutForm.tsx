'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { criarReservaAction, invokeApi, type CheckoutFormState } from './api-actions';
import { FunnelStatus } from './FunnelStatus';
import { formatBRL } from './format';
import type { Oferta } from './types';

export function CheckoutForm({ selecaoId }: { selecaoId: string }) {
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [loadErro, setLoadErro] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<CheckoutFormState, FormData>(
    criarReservaAction,
    null
  );
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [numero, setNumero] = useState('4242424242424242');
  const [mes, setMes] = useState('12');
  const [ano, setAno] = useState('30');
  const [cvv, setCvv] = useState('123');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await invokeApi(`/selecoes/${selecaoId}`);
        if (!res.ok) {
          if (!cancelled) setLoadErro('Seleção não encontrada.');
          return;
        }
        const json = res.json as { oferta: Oferta };
        if (!cancelled) setOferta(json.oferta);
      } catch {
        if (!cancelled) setLoadErro('Não foi possível carregar o checkout. Tente de novo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selecaoId]);

  if (!oferta && !loadErro) return <FunnelStatus kind="loading">Carregando…</FunnelStatus>;
  if (loadErro && !oferta) return <FunnelStatus kind="error">{loadErro}</FunnelStatus>;

  return (
    <form className="panel" action={formAction} style={{ display: 'grid', gap: '0.85rem' }}>
      <h1 style={{ margin: 0 }}>Checkout</h1>
      <input type="hidden" name="selecaoId" value={selecaoId} />
      {oferta ? (
        <p className="muted" style={{ margin: 0 }}>
          Total a cobrar: <strong>{formatBRL(oferta.precoCentavos)}</strong> (preço da oferta)
        </p>
      ) : null}
      <label>
        Nome do viajante
        <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
      </label>
      <label>
        E-mail
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label>
        Número do cartão
        <input
          name="numero"
          value={numero}
          onChange={(e) => setNumero(e.target.value)}
          required
          inputMode="numeric"
        />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
        <label>
          Mês
          <input name="mes" value={mes} onChange={(e) => setMes(e.target.value)} required />
        </label>
        <label>
          Ano (AA)
          <input name="ano" value={ano} onChange={(e) => setAno(e.target.value)} required />
        </label>
        <label>
          CVV
          <input name="cvv" value={cvv} onChange={(e) => setCvv(e.target.value)} required />
        </label>
      </div>
      {state?.error ? <FunnelStatus kind="error">{state.error}</FunnelStatus> : null}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link className="btn secondary" href={`/revisao/${selecaoId}`}>
          Voltar
        </Link>
        <button type="submit" disabled={pending}>
          {pending ? 'Processando…' : 'Pagar e reservar'}
        </button>
      </div>
    </form>
  );
}
