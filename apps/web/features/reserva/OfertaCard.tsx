import { formatBRL, formatDuracao } from './format';
import type { Oferta } from './types';

export function OfertaCard({
  oferta,
  action,
}: {
  oferta: Oferta;
  action?: React.ReactNode;
}) {
  const ida = oferta.trechos.find((t) => t.sentido === 'ida');
  const volta = oferta.trechos.find((t) => t.sentido === 'volta');
  return (
    <article className="panel" style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <strong>{ida?.companhia ?? 'Companhia'}</strong>
        <strong>{formatBRL(oferta.precoCentavos)}</strong>
      </div>
      {ida ? (
        <p style={{ margin: 0 }}>
          Ida {ida.origem}→{ida.destino} · {ida.data} · {ida.partida}–{ida.chegada} ·{' '}
          {formatDuracao(ida.duracaoMin)} · {ida.paradas === 0 ? 'direto' : `${ida.paradas} parada(s)`}
        </p>
      ) : null}
      {volta ? (
        <p style={{ margin: 0 }}>
          Volta {volta.origem}→{volta.destino} · {volta.data} · {volta.partida}–{volta.chegada} ·{' '}
          {formatDuracao(volta.duracaoMin)} ·{' '}
          {volta.paradas === 0 ? 'direto' : `${volta.paradas} parada(s)`}
        </p>
      ) : null}
      {action}
    </article>
  );
}
