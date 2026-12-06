import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { Store } from './store.js';
import type {
  FlightSource,
  NewReservationInput,
  NewSearchInput,
  OfferRecord,
  ReservationRecord,
  SearchRecord,
  SelectionRecord,
  SegmentRecord,
} from './types.js';

type OfferRow = {
  id: string;
  busca_id: string;
  preco_centavos: number;
  moeda: string;
};

type SegmentRow = {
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

/** Map English domain source → Portuguese DB CHECK value. */
function toDbSource(source: FlightSource): 'catalogo' | 'duffel' {
  return source === 'catalog' ? 'catalogo' : 'duffel';
}

function fromDbSource(fonte: string): FlightSource {
  return fonte === 'catalogo' ? 'catalog' : 'duffel';
}

function toDbDirection(direction: 'outbound' | 'return'): 'ida' | 'volta' {
  return direction === 'outbound' ? 'ida' : 'volta';
}

function fromDbDirection(sentido: 'ida' | 'volta'): 'outbound' | 'return' {
  return sentido === 'ida' ? 'outbound' : 'return';
}

function mapSegment(row: SegmentRow): SegmentRecord {
  return {
    id: row.id,
    direction: fromDbDirection(row.sentido),
    origin: row.origem.trim(),
    destination: row.destino.trim(),
    date: String(row.data).slice(0, 10),
    departure: row.partida,
    arrival: row.chegada,
    durationMin: row.duracao_min,
    airline: row.companhia,
    stops: row.paradas,
  };
}

export class PgStore implements Store {
  constructor(private readonly pool: Pool) {}

  async ping(): Promise<boolean> {
    const r = await this.pool.query('SELECT 1 AS ok');
    return r.rowCount === 1;
  }

  async createSearch(input: NewSearchInput): Promise<SearchRecord> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO buscas (id, origem, destino, ida, volta, fonte)
         VALUES ($1, $2, $3, $4::date, $5::date, $6)`,
        [
          input.id,
          input.origin,
          input.destination,
          input.departureDate,
          input.returnDate,
          toDbSource(input.source),
        ],
      );
      for (const o of input.offers) {
        await client.query(
          `INSERT INTO ofertas (id, busca_id, preco_centavos, moeda)
           VALUES ($1, $2, $3, 'BRL')`,
          [o.id, input.id, o.priceCents],
        );
        for (const t of o.segments) {
          await client.query(
            `INSERT INTO trechos
             (id, oferta_id, sentido, origem, destino, data, partida, chegada, duracao_min, companhia, paradas)
             VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11)`,
            [
              t.id ?? randomUUID(),
              o.id,
              toDbDirection(t.direction),
              t.origin,
              t.destination,
              t.date,
              t.departure,
              t.arrival,
              t.durationMin,
              t.airline,
              t.stops,
            ],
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
    const search = await this.getSearch(input.id);
    if (!search) throw new Error('search_missing_after_insert');
    return search;
  }

  async getSearch(id: string): Promise<SearchRecord | null> {
    const b = await this.pool.query(
      `SELECT id, origem, destino, ida::text, volta::text, fonte, created_at
       FROM buscas WHERE id = $1`,
      [id],
    );
    if (!b.rowCount) return null;
    const row = b.rows[0]!;
    const offers = await this.loadOffersForSearch(id);
    return {
      id: row.id,
      origin: row.origem.trim(),
      destination: row.destino.trim(),
      departureDate: String(row.ida).slice(0, 10),
      returnDate: String(row.volta).slice(0, 10),
      source: fromDbSource(row.fonte),
      createdAt: row.created_at,
      offers,
    };
  }

  async getOffer(id: string): Promise<OfferRecord | null> {
    const r = await this.pool.query<OfferRow>(
      `SELECT id, busca_id, preco_centavos, moeda FROM ofertas WHERE id = $1`,
      [id],
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    const segments = await this.loadSegments(id);
    return {
      id: row.id,
      searchId: row.busca_id,
      priceCents: row.preco_centavos,
      currency: 'BRL',
      segments,
    };
  }

  async createSelection(id: string, offerId: string): Promise<SelectionRecord | null> {
    const offer = await this.getOffer(offerId);
    if (!offer) return null;
    await this.pool.query(`INSERT INTO selecoes (id, oferta_id) VALUES ($1, $2)`, [id, offerId]);
    return this.getSelection(id);
  }

  async getSelection(id: string): Promise<SelectionRecord | null> {
    const r = await this.pool.query(
      `SELECT id, oferta_id, created_at FROM selecoes WHERE id = $1`,
      [id],
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    const offer = await this.getOffer(row.oferta_id);
    if (!offer) return null;
    return {
      id: row.id,
      offerId: row.oferta_id,
      offer,
      createdAt: row.created_at,
    };
  }

  async createReservation(input: NewReservationInput): Promise<ReservationRecord> {
    await this.pool.query(
      `INSERT INTO reservas
       (reservation_id, selecao_id, total_centavos, viajante_nome, viajante_email, cartao_final)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        input.reservationId,
        input.selectionId,
        input.totalCents,
        input.travelerName,
        input.travelerEmail,
        input.cardLast4,
      ],
    );
    const reservation = await this.getReservation(input.reservationId);
    if (!reservation) throw new Error('reservation_missing_after_insert');
    return reservation;
  }

  async getReservation(reservationId: string): Promise<ReservationRecord | null> {
    const r = await this.pool.query(
      `SELECT reservation_id, selecao_id, total_centavos, viajante_nome, viajante_email, cartao_final, created_at
       FROM reservas WHERE reservation_id = $1`,
      [reservationId],
    );
    if (!r.rowCount) return null;
    const row = r.rows[0]!;
    return {
      reservationId: row.reservation_id,
      selectionId: row.selecao_id,
      totalCents: row.total_centavos,
      travelerName: row.viajante_nome,
      travelerEmail: row.viajante_email,
      cardLast4: row.cartao_final,
      createdAt: row.created_at,
    };
  }

  private async loadOffersForSearch(searchId: string): Promise<OfferRecord[]> {
    const r = await this.pool.query<OfferRow>(
      `SELECT id, busca_id, preco_centavos, moeda FROM ofertas WHERE busca_id = $1 ORDER BY id`,
      [searchId],
    );
    const out: OfferRecord[] = [];
    for (const row of r.rows) {
      out.push({
        id: row.id,
        searchId: row.busca_id,
        priceCents: row.preco_centavos,
        currency: 'BRL',
        segments: await this.loadSegments(row.id),
      });
    }
    return out;
  }

  private async loadSegments(offerId: string): Promise<SegmentRecord[]> {
    const r = await this.pool.query<SegmentRow>(
      `SELECT id, oferta_id, sentido, origem, destino, data::text, partida, chegada, duracao_min, companhia, paradas
       FROM trechos WHERE oferta_id = $1 ORDER BY sentido, id`,
      [offerId],
    );
    return r.rows.map(mapSegment);
  }
}

export async function withPgClient<T>(
  pool: Pool,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
