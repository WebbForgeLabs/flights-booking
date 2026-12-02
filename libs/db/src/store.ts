import type {
  BuscaRecord,
  NovaBuscaInput,
  NovaReservaInput,
  OfertaRecord,
  ReservaRecord,
  SelecaoRecord,
} from './types.js';

export interface Store {
  ping(): Promise<boolean>;
  createBusca(input: NovaBuscaInput): Promise<BuscaRecord>;
  getBusca(id: string): Promise<BuscaRecord | null>;
  getOferta(id: string): Promise<OfertaRecord | null>;
  createSelecao(id: string, ofertaId: string): Promise<SelecaoRecord | null>;
  getSelecao(id: string): Promise<SelecaoRecord | null>;
  createReserva(input: NovaReservaInput): Promise<ReservaRecord>;
  getReserva(reservationId: string): Promise<ReservaRecord | null>;
}
