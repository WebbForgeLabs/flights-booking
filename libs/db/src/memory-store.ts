import { randomUUID } from 'node:crypto';
import type { Store } from './store.js';
import type {
  BuscaRecord,
  NovaBuscaInput,
  NovaReservaInput,
  OfertaRecord,
  ReservaRecord,
  SelecaoRecord,
  TrechoRecord,
} from './types.js';

export class MemoryStore implements Store {
  private buscas = new Map<string, BuscaRecord>();
  private ofertas = new Map<string, OfertaRecord>();
  private selecoes = new Map<string, SelecaoRecord>();
  private reservas = new Map<string, ReservaRecord>();

  async ping(): Promise<boolean> {
    return true;
  }

  async createBusca(input: NovaBuscaInput): Promise<BuscaRecord> {
    const ofertas: OfertaRecord[] = input.ofertas.map((o) => {
      const trechos: TrechoRecord[] = o.trechos.map((t) => ({
        id: t.id ?? randomUUID(),
        sentido: t.sentido,
        origem: t.origem,
        destino: t.destino,
        data: t.data,
        partida: t.partida,
        chegada: t.chegada,
        duracaoMin: t.duracaoMin,
        companhia: t.companhia,
        paradas: t.paradas,
      }));
      const oferta: OfertaRecord = {
        id: o.id,
        buscaId: input.id,
        precoCentavos: o.precoCentavos,
        moeda: 'BRL',
        trechos,
      };
      this.ofertas.set(oferta.id, oferta);
      return oferta;
    });
    const busca: BuscaRecord = {
      id: input.id,
      origem: input.origem,
      destino: input.destino,
      ida: input.ida,
      volta: input.volta,
      fonte: input.fonte,
      createdAt: new Date(),
      ofertas,
    };
    this.buscas.set(busca.id, busca);
    return structuredClone(busca);
  }

  async getBusca(id: string): Promise<BuscaRecord | null> {
    const b = this.buscas.get(id);
    return b ? structuredClone(b) : null;
  }

  async getOferta(id: string): Promise<OfertaRecord | null> {
    const o = this.ofertas.get(id);
    return o ? structuredClone(o) : null;
  }

  async createSelecao(id: string, ofertaId: string): Promise<SelecaoRecord | null> {
    const oferta = this.ofertas.get(ofertaId);
    if (!oferta) return null;
    const selecao: SelecaoRecord = {
      id,
      ofertaId,
      oferta: structuredClone(oferta),
      createdAt: new Date(),
    };
    this.selecoes.set(id, selecao);
    return structuredClone(selecao);
  }

  async getSelecao(id: string): Promise<SelecaoRecord | null> {
    const s = this.selecoes.get(id);
    return s ? structuredClone(s) : null;
  }

  async createReserva(input: NovaReservaInput): Promise<ReservaRecord> {
    const reserva: ReservaRecord = {
      reservationId: input.reservationId,
      selecaoId: input.selecaoId,
      totalCentavos: input.totalCentavos,
      viajanteNome: input.viajanteNome,
      viajanteEmail: input.viajanteEmail,
      cartaoFinal: input.cartaoFinal,
      createdAt: new Date(),
    };
    this.reservas.set(reserva.reservationId, reserva);
    return structuredClone(reserva);
  }

  async getReserva(reservationId: string): Promise<ReservaRecord | null> {
    const r = this.reservas.get(reservationId);
    return r ? structuredClone(r) : null;
  }
}
