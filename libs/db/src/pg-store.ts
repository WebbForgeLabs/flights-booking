import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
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

type OfertaRow = {
  id: string;
  busca_id: string;
  preco_centavos: number;
  moeda: string;
};

type TrechoRow = {
  id: string;
  oferta_id: string;
  sentido: 'ida' | 'volta';
  origem: string;
  destino: string;
  data: string;
  partida: string;
  chegada: string;
  duracao_min: number;
  companhia: string;
  paradas: number;
};

function mapTrecho(row: TrechoRow): TrechoRecord {
  return {
    id: row.id,
    sentido: row.sentido,
    origem: row.origem.trim(),
    destino: row.destino.trim(),
    data: String(row.data).slice(0, 10),
    partida: row.partida,
    chegada: row.chegada,
    duracaoMin: row.duracao_min,
    companhia: row.companhia,
    paradas: row.paradas,
  };
}

export class PgStore implements Store {
  constructor(private readonly pool: Pool) {}

  async ping(): Promise<boolean> {
    const r = await this.pool.query('SELECT 1 AS ok');
    return r.rowCount === 1;
  }

  async createBusca(input: NovaBuscaInput): Promise<BuscaRecord> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO buscas (id, origem, destino, ida, volta, fonte)
         VALUES ($1, $2, $3, $4::date, $5::date, $6)`,
        [input.id, input.origem, input.destino, input.ida, input.volta, input.fonte]
      );
      for (const o of input.ofertas) {
        await client.query(
          `INSERT INTO ofertas (id, busca_id, preco_centavos, moeda)
           VALUES ($1, $2, $3, 'BRL')`,
          [o.id, input.id, o.precoCentavos]
        );
        for (const t of o.trechos) {
          await client.query(
            `INSERT INTO trechos
             (id, oferta_id, sentido, origem, destino, data, partida, chegada, duracao_min, companhia, paradas)
             VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11)`,
            [
              t.id ?? randomUUID(),
              o.id,
              t.sentido,
              t.origem,
              t.destino,
              t.data,
              t.partida,
              t.chegada,
              t.duracaoMin,
              t.companhia,
              t.paradas,
            ]
          );
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    const busca = await this.getBusca(input.id);
    if (!busca) throw new Error('busca_missing_after_insert');
    return busca;
  }

  async getBusca(id: string): Promise<BuscaRecord | null> {
    const b = await this.pool.query(
      `SELECT id, origem, destino, ida::text, volta::text, fonte, created_at
       FROM buscas WHERE id = $1`,
      [id]
    );
    if (!b.rowCount) return null;
    const row = b.rows[0]!;
    const ofertas = await this.loadOfertasForBusca(id);
    return {
      id: row.id,
      origem: row.origem.trim(),
      destino: row.destino.trim(),
      ida: String(row.ida).slice(0, 10),
      volta: String(row.volta).slice(0, 10),
      fonte: row.fonte,
      createdAt: row.created_at,
      ofertas,
    };
  }

  async getOferta(id: string): Promise<OfertaRecord | null> {
    const r = await this.pool.query<OfertaRow>(
      `SELECT id, busca_id, preco_centavos, moeda FROM ofertas WHERE id = $1`,
      [id]
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    const trechos = await this.loadTrechos(id);
    return {
      id: row.id,
      buscaId: row.busca_id,
      precoCentavos: row.preco_centavos,
      moeda: 'BRL',
      trechos,
    };
  }

  async createSelecao(id: string, ofertaId: string): Promise<SelecaoRecord | null> {
    const oferta = await this.getOferta(ofertaId);
    if (!oferta) return null;
    await this.pool.query(`INSERT INTO selecoes (id, oferta_id) VALUES ($1, $2)`, [id, ofertaId]);
    return this.getSelecao(id);
  }

  async getSelecao(id: string): Promise<SelecaoRecord | null> {
    const r = await this.pool.query(
      `SELECT id, oferta_id, created_at FROM selecoes WHERE id = $1`,
      [id]
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    const oferta = await this.getOferta(row.oferta_id);
    if (!oferta) return null;
    return {
      id: row.id,
      ofertaId: row.oferta_id,
      oferta,
      createdAt: row.created_at,
    };
  }

  async createReserva(input: NovaReservaInput): Promise<ReservaRecord> {
    await this.pool.query(
      `INSERT INTO reservas
       (reservation_id, selecao_id, total_centavos, viajante_nome, viajante_email, cartao_final)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        input.reservationId,
        input.selecaoId,
        input.totalCentavos,
        input.viajanteNome,
        input.viajanteEmail,
        input.cartaoFinal,
      ]
    );
    const reserva = await this.getReserva(input.reservationId);
    if (!reserva) throw new Error('reserva_missing_after_insert');
    return reserva;
  }

  async getReserva(reservationId: string): Promise<ReservaRecord | null> {
    const r = await this.pool.query(
      `SELECT reservation_id, selecao_id, total_centavos, viajante_nome, viajante_email, cartao_final, created_at
       FROM reservas WHERE reservation_id = $1`,
      [reservationId]
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    return {
      reservationId: row.reservation_id,
      selecaoId: row.selecao_id,
      totalCentavos: row.total_centavos,
      viajanteNome: row.viajante_nome,
      viajanteEmail: row.viajante_email,
      cartaoFinal: row.cartao_final,
      createdAt: row.created_at,
    };
  }

  private async loadOfertasForBusca(buscaId: string): Promise<OfertaRecord[]> {
    const r = await this.pool.query<OfertaRow>(
      `SELECT id, busca_id, preco_centavos, moeda FROM ofertas WHERE busca_id = $1 ORDER BY id`,
      [buscaId]
    );
    const out: OfertaRecord[] = [];
    for (const row of r.rows) {
      out.push({
        id: row.id,
        buscaId: row.busca_id,
        precoCentavos: row.preco_centavos,
        moeda: 'BRL',
        trechos: await this.loadTrechos(row.id),
      });
    }
    return out;
  }

  private async loadTrechos(ofertaId: string): Promise<TrechoRecord[]> {
    const r = await this.pool.query<TrechoRow>(
      `SELECT id, oferta_id, sentido, origem, destino, data::text, partida, chegada, duracao_min, companhia, paradas
       FROM trechos WHERE oferta_id = $1 ORDER BY sentido, id`,
      [ofertaId]
    );
    return r.rows.map(mapTrecho);
  }
}

export async function withPgClient<T>(
  pool: Pool,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
