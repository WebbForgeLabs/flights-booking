export type Trecho = {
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

export type Oferta = {
  id: string;
  precoCentavos: number;
  moeda: 'BRL';
  trechos: Trecho[];
};

export type BuscaResult = {
  id: string;
  fonte: 'catalogo' | 'duffel';
  ofertas: Oferta[];
};
