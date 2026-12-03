'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import {
  UNSAFE_METHODS,
  fetchUpstream,
  parseApiPath,
  parseSetCookiePair,
  readSetCookies,
} from '../../lib/proxy-api';

export type ApiActionResult = {
  ok: boolean;
  status: number;
  json: unknown;
};

function cookieHeaderFromJar(
  jar: Awaited<ReturnType<typeof cookies>>,
  overrides: Record<string, string> = {}
): string {
  const map = new Map(jar.getAll().map((c) => [c.name, c.value]));
  for (const [k, v] of Object.entries(overrides)) map.set(k, v);
  return [...map.entries()].map(([n, v]) => `${n}=${v}`).join('; ');
}

async function applyUpstreamCookies(headers: Headers): Promise<Record<string, string>> {
  const jar = await cookies();
  const applied: Record<string, string> = {};
  for (const raw of readSetCookies(headers)) {
    const pair = parseSetCookiePair(raw);
    if (!pair) continue;
    let value = pair.value;
    try {
      value = decodeURIComponent(pair.value);
    } catch {
      /* why: value may already be decoded */
    }
    jar.set(pair.name, value, {
      path: '/',
      sameSite: 'lax',
      httpOnly: false,
    });
    applied[pair.name] = value;
  }
  return applied;
}

/**
 * why: Zephyr/CF returns 1003 for App Router `/api` Route Handlers; Server Actions
 * POST to the page Worker path and then call Railway with SERVER_API_URL.
 */
export async function invokeApi(
  path: string,
  init: { method?: string; body?: string } = {}
): Promise<ApiActionResult> {
  const segments = parseApiPath(path);
  if (!segments) {
    return { ok: false, status: 404, json: { error: 'not_found' } };
  }

  const method = (init.method ?? 'GET').toUpperCase();
  const jar = await cookies();
  const overrides: Record<string, string> = {};

  if (UNSAFE_METHODS.has(method) && !jar.get('fz_csrf')?.value) {
    const seedHeaders = new Headers({ accept: 'application/json' });
    const existing = cookieHeaderFromJar(jar);
    if (existing) seedHeaders.set('cookie', existing);
    const seed = await fetchUpstream({
      segments: ['health'],
      method: 'GET',
      headers: seedHeaders,
    });
    if (seed.ok) {
      Object.assign(overrides, await applyUpstreamCookies(seed.headers));
    }
  }

  const forward = new Headers({ accept: 'application/json' });
  const cookieHeader = cookieHeaderFromJar(await cookies(), overrides);
  if (cookieHeader) forward.set('cookie', cookieHeader);
  if (UNSAFE_METHODS.has(method)) {
    const csrf = overrides.fz_csrf ?? (await cookies()).get('fz_csrf')?.value;
    if (csrf) forward.set('x-csrf-token', csrf);
    forward.set('x-requested-with', 'fetch');
  }
  if (init.body) forward.set('content-type', 'application/json');

  const upstream = await fetchUpstream({
    segments,
    method,
    headers: forward,
    body: init.body ?? null,
  });
  if (!upstream.ok) {
    const status = upstream.error === 'network_error' ? 502 : 404;
    return {
      ok: false,
      status,
      json: { error: upstream.error === 'network_error' ? 'network_error' : 'not_found' },
    };
  }

  await applyUpstreamCookies(upstream.headers);

  let json: unknown = null;
  if (upstream.body && upstream.body.byteLength > 0) {
    const text = new TextDecoder().decode(upstream.body);
    try {
      json = JSON.parse(text) as unknown;
    } catch {
      json = { error: 'invalid_json' };
    }
  }
  return { ok: upstream.status >= 200 && upstream.status < 300, status: upstream.status, json };
}

export type BuscaFormState = { error: string } | null;

/** why: native form POST works before client hydration (e2e + Zephyr). */
function formField(formData: FormData, name: string): string {
  const raw = formData.get(name) ?? formData.get(`_1_${name}`);
  return String(raw ?? '');
}

export async function criarBuscaAction(
  _prev: BuscaFormState,
  formData: FormData
): Promise<BuscaFormState> {
  const origem = formField(formData, 'origem').trim().toUpperCase();
  const destino = formField(formData, 'destino').trim().toUpperCase();
  const ida = formField(formData, 'ida');
  const volta = formField(formData, 'volta');
  const res = await invokeApi('/buscas', {
    method: 'POST',
    body: JSON.stringify({ origem, destino, ida, volta }),
  });
  if (!res.ok) {
    return { error: 'Não foi possível buscar voos. Confira origem, destino e datas.' };
  }
  const data = res.json as { id?: string };
  if (!data?.id) {
    return { error: 'Não foi possível buscar voos. Tente de novo.' };
  }
  redirect(`/voos?buscaId=${encodeURIComponent(data.id)}`);
}

export type SelecaoFormState = { error: string } | null;

export async function criarSelecaoAction(
  _prev: SelecaoFormState,
  formData: FormData
): Promise<SelecaoFormState> {
  const ofertaId = String(formData.get('ofertaId') ?? '');
  const res = await invokeApi('/selecoes', {
    method: 'POST',
    body: JSON.stringify({ ofertaId }),
  });
  if (!res.ok) {
    return { error: 'Não foi possível selecionar esta oferta.' };
  }
  const json = res.json as { id?: string };
  if (!json?.id) {
    return { error: 'Não foi possível selecionar esta oferta. Tente de novo.' };
  }
  redirect(`/revisao/${json.id}`);
}

export type CheckoutFormState = { error: string } | null;

export async function criarReservaAction(
  _prev: CheckoutFormState,
  formData: FormData
): Promise<CheckoutFormState> {
  const selecaoId = String(formData.get('selecaoId') ?? '');
  const nome = String(formData.get('nome') ?? '');
  const email = String(formData.get('email') ?? '');
  const numero = String(formData.get('numero') ?? '');
  const mes = Number(formData.get('mes'));
  const ano = Number(formData.get('ano'));
  const cvv = String(formData.get('cvv') ?? '');
  const res = await invokeApi('/reservas', {
    method: 'POST',
    body: JSON.stringify({
      selecaoId,
      viajante: { nome, email },
      cartao: { numero, mes, ano, cvv },
    }),
  });
  if (res.status === 402) {
    return { error: 'Pagamento recusado. Tente outro cartão.' };
  }
  if (!res.ok) {
    return { error: 'Não foi possível concluir a reserva. Confira os dados.' };
  }
  const json = res.json as { reservationId?: string };
  if (!json?.reservationId) {
    return { error: 'Não foi possível concluir a reserva. Tente de novo.' };
  }
  redirect(`/reservas/${json.reservationId}`);
}
