import { describe, expect, it } from 'vitest';
import { validarDatasBusca } from '../src/datas.js';

describe('busca datas origem destino BUSCA-02 a BUSCA-04', () => {
  const noonSp = new Date('2026-12-02T15:00:00.000Z');

  it('rejects same origin and destination', () => {
    expect(
      validarDatasBusca({
        origem: 'GRU',
        destino: 'gru',
        ida: '2026-12-10',
        volta: '2026-12-15',
        now: noonSp,
      })
    ).toBe('origem_destino_iguais');
  });

  it('rejects outbound before today in America Sao Paulo', () => {
    const lateNight = new Date('2026-12-03T02:30:00.000Z');
    expect(
      validarDatasBusca({
        origem: 'GRU',
        destino: 'GIG',
        ida: '2026-12-01',
        volta: '2026-12-10',
        now: lateNight,
      })
    ).toBe('ida_passada');
  });

  it('rejects return before outbound', () => {
    expect(
      validarDatasBusca({
        origem: 'GRU',
        destino: 'GIG',
        ida: '2026-12-20',
        volta: '2026-12-10',
        now: noonSp,
      })
    ).toBe('volta_antes_ida');
  });

  it('accepts valid round trip on or after today', () => {
    expect(
      validarDatasBusca({
        origem: 'GRU',
        destino: 'GIG',
        ida: '2026-12-02',
        volta: '2026-12-09',
        now: noonSp,
      })
    ).toBeNull();
  });
});
