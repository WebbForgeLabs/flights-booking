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

type ApiActionResult = {
  ok: boolean;
  status: number;
  json: unknown;
};

function cookieHeaderFromJar(
  jar: Awaited<ReturnType<typeof cookies>>,
  overrides: Record<string, string> = {},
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
  init: { method?: string; body?: string } = {},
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

export type SearchFormState = { error: string } | null;

/** why: native form POST works before client hydration (e2e + Zephyr). */
function formField(formData: FormData, name: string): string {
  const raw = formData.get(name) ?? formData.get(`_1_${name}`);
  return String(raw ?? '');
}

export async function createSearchAction(
  _prev: SearchFormState,
  formData: FormData,
): Promise<SearchFormState> {
  const origin = formField(formData, 'origin').trim().toUpperCase();
  const destination = formField(formData, 'destination').trim().toUpperCase();
  const departureDate = formField(formData, 'departureDate');
  const returnDate = formField(formData, 'returnDate');
  const res = await invokeApi('/searches', {
    method: 'POST',
    body: JSON.stringify({ origin, destination, departureDate, returnDate }),
  });
  if (!res.ok) {
    return { error: 'Could not search flights. Check origin, destination, and dates.' };
  }
  const data = res.json as { id?: string };
  if (!data?.id) {
    return { error: 'Could not search flights. Try again.' };
  }
  redirect(`/flights?searchId=${encodeURIComponent(data.id)}`);
}

export type SelectionFormState = { error: string } | null;

export async function createSelectionAction(
  _prev: SelectionFormState,
  formData: FormData,
): Promise<SelectionFormState> {
  const offerId = String(formData.get('offerId') ?? '');
  const res = await invokeApi('/selections', {
    method: 'POST',
    body: JSON.stringify({ offerId }),
  });
  if (!res.ok) {
    return { error: 'Could not select this offer.' };
  }
  const json = res.json as { id?: string };
  if (!json?.id) {
    return { error: 'Could not select this offer. Try again.' };
  }
  redirect(`/review/${json.id}`);
}

export type CheckoutFormState = { error: string } | null;

export async function createReservationAction(
  _prev: CheckoutFormState,
  formData: FormData,
): Promise<CheckoutFormState> {
  const selectionId = String(formData.get('selectionId') ?? '');
  const name = String(formData.get('name') ?? '');
  const email = String(formData.get('email') ?? '');
  const number = String(formData.get('number') ?? '');
  const month = Number(formData.get('month'));
  const year = Number(formData.get('year'));
  const cvv = String(formData.get('cvv') ?? '');
  const res = await invokeApi('/reservations', {
    method: 'POST',
    body: JSON.stringify({
      selectionId,
      traveler: { name, email },
      card: { number, month, year, cvv },
    }),
  });
  if (res.status === 402) {
    return { error: 'Payment declined. Try another card.' };
  }
  if (!res.ok) {
    return { error: 'Could not complete the reservation. Check your details.' };
  }
  const json = res.json as { reservationId?: string };
  if (!json?.reservationId) {
    return { error: 'Could not complete the reservation. Try again.' };
  }
  redirect(`/reservations/${json.reservationId}`);
}
