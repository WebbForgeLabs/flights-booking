export const ALLOWED_ROOTS = new Set(['health', 'searches', 'selections', 'reservations']);
export const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export const NO_BODY_STATUSES = new Set([204, 205, 304]);

function readServerApiUrl(): string {
  const override = process.env.FZ_SERVER_API_URL_OVERRIDE?.trim();
  if (override) return override;
  const fromProcess = process.env.SERVER_API_URL?.trim();
  if (fromProcess) return fromProcess;
  // why: Zephyr Workers may omit wrangler vars from process.env; fall back to production API.
  return 'https://flights-api-production-5dc7be17.up.railway.app';
}

function upstreamBase(): URL {
  return new URL(readServerApiUrl().replace(/\/+$/, ''));
}

/** invariant: only health|searches|selections|reservations; reject traversal. */
export function parseApiPath(path: string): string[] | null {
  const trimmed = path.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!trimmed) return null;
  const segments = trimmed.split('/');
  if (!ALLOWED_ROOTS.has(segments[0] ?? '')) return null;
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || /[\\/\0]/.test(seg)) return null;
  }
  return segments;
}

export function rewriteSetCookie(raw: string, isHttps: boolean): string {
  let out = raw.replace(/;\s*domain=[^;]+/gi, '');
  if (!isHttps) {
    out = out.replace(/;\s*secure/gi, '');
  }
  return out;
}

export function readSetCookies(headers: Headers): string[] {
  const withHelper = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withHelper.getSetCookie === 'function') {
    return withHelper.getSetCookie();
  }
  const single = headers.get('set-cookie');
  return single ? [single] : [];
}

export type UpstreamOk = { ok: true; status: number; headers: Headers; body: ArrayBuffer | null };
export type UpstreamErr = { ok: false; error: 'not_found' | 'network_error' };

export async function fetchUpstream(input: {
  segments: string[];
  search?: string;
  method: string;
  headers: Headers;
  body?: ArrayBuffer | string | null;
}): Promise<UpstreamOk | UpstreamErr> {
  const base = upstreamBase();
  const encodedPath = input.segments.map((s) => encodeURIComponent(s)).join('/');
  const basePath = base.pathname.replace(/\/+$/, '');
  const search = input.search ?? '';
  const target = new URL(`${base.origin}${basePath}/${encodedPath}${search}`);
  if (target.origin !== base.origin) return { ok: false, error: 'not_found' };

  const method = input.method.toUpperCase();
  try {
    const upstream = await fetch(target, {
      method,
      headers: input.headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : (input.body ?? undefined),
      redirect: 'manual',
    });
    const buf =
      NO_BODY_STATUSES.has(upstream.status) || method === 'HEAD'
        ? null
        : await upstream.arrayBuffer();
    return { ok: true, status: upstream.status, headers: upstream.headers, body: buf };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

/** why: cookies().set needs name/value; Domain/flags stay on the wire response. */
export function parseSetCookiePair(raw: string): { name: string; value: string } | null {
  const first = raw.split(';')[0]?.trim();
  if (!first) return null;
  const eq = first.indexOf('=');
  if (eq <= 0) return null;
  return { name: first.slice(0, eq), value: first.slice(eq + 1) };
}
