import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../src/memory-store.js';

describe('MemoryStore', () => {
  it('persists busca, selecao and reserva with last4 only', async () => {
    const store = new MemoryStore();
    const busca = await store.createBusca({
      id: 'b1',
      origem: 'GRU',
      destino: 'GIG',
      ida: '2026-12-10',
      volta: '2026-12-15',
      fonte: 'catalogo',
      ofertas: [
        {
          id: 'o1',
          precoCentavos: 19900,
          trechos: [
            {
              sentido: 'ida',
              origem: 'GRU',
              destino: 'GIG',
              data: '2026-12-10',
              partida: '08:00',
              chegada: '09:10',
              duracaoMin: 70,
              companhia: 'GOL',
              paradas: 0,
            },
            {
              sentido: 'volta',
              origem: 'GIG',
              destino: 'GRU',
              data: '2026-12-15',
              partida: '18:00',
              chegada: '19:10',
              duracaoMin: 70,
              companhia: 'GOL',
              paradas: 0,
            },
          ],
        },
      ],
    });
    expect(busca.ofertas).toHaveLength(1);

    const selecao = await store.createSelecao('s1', 'o1');
    expect(selecao?.oferta.precoCentavos).toBe(19900);

    const reserva = await store.createReserva({
      reservationId: 'FZ-ABCD2345',
      selecaoId: 's1',
      totalCentavos: 19900,
      viajanteNome: 'Ana',
      viajanteEmail: 'ana@example.com',
      cartaoFinal: '4242',
    });
    expect(reserva.cartaoFinal).toBe('4242');
    expect(JSON.stringify(reserva)).not.toMatch(/4242424242424242/);
  });
});
