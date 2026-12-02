export type FonteVoos = 'catalogo' | 'duffel';

export type TrechoRecord = {
  id: string;
  sentido: 'ida' | 'volta';
  origem: string;
  destino: string;
  data: string;
  partida: string;
  chegada: string;
  duracaoMin: number;
  companhia: string;
  paradas: number;
};

export type OfertaRecord = {
  id: string;
  buscaId: string;
  precoCentavos: number;
  moeda: 'BRL';
  trechos: TrechoRecord[];
};

export type BuscaRecord = {
  id: string;
  origem: string;
  destino: string;
  ida: string;
  volta: string;
  fonte: FonteVoos;
  createdAt: Date;
  ofertas: OfertaRecord[];
};

export type SelecaoRecord = {
  id: string;
  ofertaId: string;
  oferta: OfertaRecord;
  createdAt: Date;
};

export type ReservaRecord = {
  reservationId: string;
  selecaoId: string;
  totalCentavos: number;
  viajanteNome: string;
  viajanteEmail: string;
  cartaoFinal: string;
  createdAt: Date;
};

export type NovaBuscaInput = {
  id: string;
  origem: string;
  destino: string;
  ida: string;
  volta: string;
  fonte: FonteVoos;
  ofertas: Array<{
    id: string;
    precoCentavos: number;
    trechos: Array<Omit<TrechoRecord, 'id'> & { id?: string }>;
  }>;
};

export type NovaReservaInput = {
  reservationId: string;
  selecaoId: string;
  totalCentavos: number;
  viajanteNome: string;
  viajanteEmail: string;
  cartaoFinal: string;
};
