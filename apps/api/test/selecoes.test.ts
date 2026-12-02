import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogoProvider } from '../src/flights/catalogo-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

async function criarBusca(app: Awaited<ReturnType<typeof buildApp>>) {
  const { ida, volta } = futureDates();
  const res = await app.inject({
    method: 'POST',
    url: '/buscas',
    headers: csrfHeaders(),
    payload: { origem: 'GRU', destino: 'GIG', ida, volta },
  });
  return res.json() as { id: string; ofertas: Array<{ id: string; precoCentavos: number }> };
}

describe('selecoes (SEL-01..03)', () => {
  it('creates selection for existing offer and returns itinerary', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const busca = await criarBusca(app);
    const ofertaId = busca.ofertas[0]!.id;

    const sel = await app.inject({
      method: 'POST',
      url: '/selecoes',
      headers: csrfHeaders(),
      payload: { ofertaId },
    });
    expect(sel.statusCode).toBe(200);
    expect(sel.json().id).toBeTruthy();
    expect(sel.json().buscaId).toBe(busca.id);
    expect(sel.json().oferta.trechos.length).toBe(2);
    expect(sel.json().oferta.precoCentavos).toBe(busca.ofertas[0]!.precoCentavos);

    const get = await app.inject({ method: 'GET', url: `/selecoes/${sel.json().id}` });
    expect(get.statusCode).toBe(200);
    expect(get.json().oferta.id).toBe(ofertaId);
    expect(get.json().buscaId).toBe(busca.id);
    await app.close();
  });

  it('returns 404 selecao_inexistente for unknown offer', async () => {
    const app = await buildApp({ now: futureDates().now });
    const res = await app.inject({
      method: 'POST',
      url: '/selecoes',
      headers: csrfHeaders(),
      payload: { ofertaId: 'missing' },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'selecao_inexistente' });
    await app.close();
  });
});
