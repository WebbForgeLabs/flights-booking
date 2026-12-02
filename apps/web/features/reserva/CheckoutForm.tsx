'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { apiFetch } from '../../lib/api';
import { formatBRL } from './format';
import type { Oferta } from './types';

export function CheckoutForm({ selecaoId }: { selecaoId: string }) {
  const router = useRouter();
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [numero, setNumero] = useState('4242424242424242');
  const [mes, setMes] = useState('12');
  const [ano, setAno] = useState('30');
  const [cvv, setCvv] = useState('123');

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

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    start(async () => {
      const res = await apiFetch('/reservas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          selecaoId,
          viajante: { nome, email },
          cartao: {
            numero,
            mes: Number(mes),
            ano: Number(ano),
            cvv,
          },
        }),
      });
      if (res.status === 402) {
        setErro('Pagamento recusado. Tente outro cartão.');
        return;
      }
      if (!res.ok) {
        setErro('Não foi possível concluir a reserva. Confira os dados.');
        return;
      }
      const json = (await res.json()) as { reservationId: string };
      router.push(`/reservas/${json.reservationId}`);
    });
  }

  if (!oferta && !erro) return <p className="muted">Carregando checkout…</p>;
  if (erro && !oferta) return <p className="erro">{erro}</p>;

  return (
    <form className="panel" onSubmit={onSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
      <h1 style={{ margin: 0 }}>Checkout</h1>
      {oferta ? (
        <p className="muted" style={{ margin: 0 }}>
          Total a cobrar: <strong>{formatBRL(oferta.precoCentavos)}</strong> (preço da oferta)
        </p>
      ) : null}
      <label>
        Nome do viajante
        <input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </label>
      <label>
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Número do cartão
        <input value={numero} onChange={(e) => setNumero(e.target.value)} required inputMode="numeric" />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
        <label>
          Mês
          <input value={mes} onChange={(e) => setMes(e.target.value)} required />
        </label>
        <label>
          Ano (AA)
          <input value={ano} onChange={(e) => setAno(e.target.value)} required />
        </label>
        <label>
          CVV
          <input value={cvv} onChange={(e) => setCvv(e.target.value)} required />
        </label>
      </div>
      {erro ? <p className="erro">{erro}</p> : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Processando…' : 'Pagar e reservar'}
      </button>
    </form>
  );
}
