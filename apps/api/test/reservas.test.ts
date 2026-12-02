import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { CatalogoProvider } from '../src/flights/catalogo-provider.js';
import { csrfHeaders, futureDates } from './helpers.js';

async function selecaoPronta(app: Awaited<ReturnType<typeof buildApp>>) {
  const { ida, volta } = futureDates();
  const busca = await app.inject({
    method: 'POST',
    url: '/buscas',
    headers: csrfHeaders(),
    payload: { origem: 'GRU', destino: 'GIG', ida, volta },
  });
  const ofertaId = busca.json().ofertas[0].id as string;
  const preco = busca.json().ofertas[0].precoCentavos as number;
  const sel = await app.inject({
    method: 'POST',
    url: '/selecoes',
    headers: csrfHeaders(),
    payload: { ofertaId },
  });
  return { selecaoId: sel.json().id as string, preco };
}

const viajante = { nome: 'Ana Silva', email: 'ana@example.com' };

describe('reservas (PAG-01,02,04,05,06,07)', () => {
  it('approves 4242 card, stores last4 only, ignores client amount', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const { selecaoId, preco } = await selecaoPronta(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservas',
      headers: csrfHeaders(),
      payload: {
        selecaoId,
        viajante,
        cartao: { numero: '4242424242424242', mes: 12, ano: 30, cvv: '123' },
        valor: 1,
        totalCentavos: 1,
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.reservationId).toMatch(/^FZ-[A-HJ-NP-Z2-9]{8}$/);
    expect(body.totalCentavos).toBe(preco);
    expect(body.cartaoFinal).toBe('4242');
    expect(JSON.stringify(body)).not.toMatch(/4242424242424242/);
    expect(JSON.stringify(body)).not.toMatch(/"123"/);

    const get = await app.inject({ method: 'GET', url: `/reservas/${body.reservationId}` });
    expect(get.statusCode).toBe(200);
    expect(get.json().cartaoFinal).toBe('4242');
    expect(get.json().viajante.nome).toBe('Ana Silva');
    await app.close();
  });

  it('declines 4000…0002 without creating reservation', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const { selecaoId } = await selecaoPronta(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservas',
      headers: csrfHeaders(),
      payload: {
        selecaoId,
        viajante,
        cartao: { numero: '4000000000000002', mes: 12, ano: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(402);
    expect(res.json()).toEqual({ error: 'pagamento_recusado' });
    await app.close();
  });

  it('rejects invalid card as invalid_body', async () => {
    const app = await buildApp({ now: futureDates().now, flights: new CatalogoProvider() });
    const { selecaoId } = await selecaoPronta(app);
    const res = await app.inject({
      method: 'POST',
      url: '/reservas',
      headers: csrfHeaders(),
      payload: {
        selecaoId,
        viajante,
        cartao: { numero: '4242424242424241', mes: 12, ano: 30, cvv: '123' },
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'invalid_body' });
    await app.close();
  });
});
