import { describe, expect, it } from 'vitest';
import { gerarOfertasCatalogo } from '../src/catalogo.js';

describe('catalogo — nunca vazio (BUSCA-05)', () => {
  it('returns offers for a known route', () => {
    const ofertas = gerarOfertasCatalogo({
      origem: 'GRU',
      destino: 'GIG',
      ida: '2026-12-10',
      volta: '2026-12-15',
    });
    expect(ofertas.length).toBeGreaterThan(0);
    expect(ofertas[0]!.trechos).toHaveLength(2);
    expect(ofertas[0]!.precoCentavos).toBeGreaterThan(0);
  });

  it('returns offers for an uncommon IATA pair', () => {
    const ofertas = gerarOfertasCatalogo({
      origem: 'XYZ',
      destino: 'QWE',
      ida: '2026-12-10',
      volta: '2026-12-20',
    });
    expect(ofertas.length).toBeGreaterThan(0);
  });

  it('is deterministic for the same inputs', () => {
    const a = gerarOfertasCatalogo({
      origem: 'GRU',
      destino: 'BSB',
      ida: '2026-12-10',
      volta: '2026-12-12',
    });
    const b = gerarOfertasCatalogo({
      origem: 'GRU',
      destino: 'BSB',
      ida: '2026-12-10',
      volta: '2026-12-12',
    });
    expect(a).toEqual(b);
  });
});
