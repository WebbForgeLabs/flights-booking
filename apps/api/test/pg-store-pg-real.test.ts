import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { PgStore, runMigrations } from '@zephyr/db';

const url = process.env.TEST_DATABASE_URL;

describe.runIf(Boolean(url))('pg-real store persistence', () => {
  let pool: pg.Pool;
  let store: PgStore;

  beforeAll(async () => {
    await runMigrations(url!);
    pool = new pg.Pool({ connectionString: url });
    store = new PgStore(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it('writes busca selecao reserva and schema has only cartao_final', async () => {
    expect(await store.ping()).toBe(true);
    const stamp = Date.now();
    const buscaId = `b-${stamp}`;
    const ofertaId = `o-${stamp}`;
    const selecaoId = `s-${stamp}`;

    await store.createBusca({
      id: buscaId,
      origem: 'GRU',
      destino: 'GIG',
      ida: '2026-12-10',
      volta: '2026-12-15',
      fonte: 'catalogo',
      ofertas: [
        {
          id: ofertaId,
          precoCentavos: 25000,
          trechos: [
            {
              sentido: 'ida',
              origem: 'GRU',
              destino: 'GIG',
              data: '2026-12-10',
              partida: '10:00',
              chegada: '11:05',
              duracaoMin: 65,
              companhia: 'LATAM',
              paradas: 0,
            },
            {
              sentido: 'volta',
              origem: 'GIG',
              destino: 'GRU',
              data: '2026-12-15',
              partida: '20:00',
              chegada: '21:05',
              duracaoMin: 65,
              companhia: 'LATAM',
              paradas: 0,
            },
          ],
        },
      ],
    });

    const selecao = await store.createSelecao(selecaoId, ofertaId);
    expect(selecao).not.toBeNull();

    const rid = 'FZ-PGREAL23';
    const reserva = await store.createReserva({
      reservationId: rid,
      selecaoId: selecao!.id,
      totalCentavos: 25000,
      viajanteNome: 'Bruno',
      viajanteEmail: 'bruno@example.com',
      cartaoFinal: '4242',
    });
    expect(reserva.cartaoFinal).toBe('4242');
    expect(await store.getReserva(rid)).not.toBeNull();

    const cols = await pool.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name = 'reservas'`
    );
    const names = cols.rows.map((r: { column_name: string }) => r.column_name);
    expect(names).not.toContain('pan');
    expect(names).not.toContain('cvv');
    expect(names).toContain('cartao_final');
  });
});
