import type { OfertaRecord, TrechoRecord } from '@zephyr/db';

export function trechoPublico(t: TrechoRecord) {
  return {
    sentido: t.sentido,
    origem: t.origem,
    destino: t.destino,
    data: t.data,
    partida: t.partida,
    chegada: t.chegada,
    duracaoMin: t.duracaoMin,
    companhia: t.companhia,
    paradas: t.paradas,
  };
}

export function ofertaPublica(o: OfertaRecord) {
  return {
    id: o.id,
    precoCentavos: o.precoCentavos,
    moeda: o.moeda,
    trechos: o.trechos.map(trechoPublico),
  };
}
