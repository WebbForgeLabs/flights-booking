import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ALLOWED_ROOTS = new Set(['health', 'buscas', 'selecoes', 'reservas']);
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const NO_BODY_STATUSES = new Set([204, 205, 304]);

type RouteContext = { params: Promise<{ path: string[] }> };

function upstreamBase(): URL {
  const raw = (process.env.SERVER_API_URL ?? 'http://localhost:3022').replace(/\/+$/, '');
  return new URL(raw);
}

function resolveRequestOrigin(req: NextRequest): { proto: string; origin: string } {
  const proto = (req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(/:$/, ''))
    .split(',')[0]!
    .trim()
    .toLowerCase();
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host)
    .split(',')[0]!
    .trim();
  return { proto, origin: host ? `${proto}://${host}` : req.nextUrl.origin };
}

function originHeaderMatches(raw: string | null, expectedOrigin: string): boolean {
  if (!raw || !raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.origin === 'null') return false;
    return parsed.origin === expectedOrigin;
  } catch {
    return false;
  }
}

function readSetCookies(headers: Headers): string[] {
  const withHelper = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withHelper.getSetCookie === 'function') {
    return withHelper.getSetCookie();
  }
  const single = headers.get('set-cookie');
  return single ? [single] : [];
}

function rewriteSetCookie(raw: string, isHttps: boolean): string {
  let out = raw.replace(/;\s*domain=[^;]+/gi, '');
  if (!isHttps) {
    out = out.replace(/;\s*secure/gi, '');
  }
  return out;
}

async function proxy(req: NextRequest, ctx: RouteContext): Promise<NextResponse> {
  const { path } = await ctx.params;
  const segments = Array.isArray(path) ? path : [];
  if (segments.length === 0 || !ALLOWED_ROOTS.has(segments[0] ?? '')) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || /[\\/\0]/.test(seg)) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }
  }

  const base = upstreamBase();
  const encodedPath = segments.map((s) => encodeURIComponent(s)).join('/');
  const basePath = base.pathname.replace(/\/+$/, '');
  const target = new URL(`${base.origin}${basePath}/${encodedPath}${req.nextUrl.search}`);
  if (target.origin !== base.origin) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const method = req.method.toUpperCase();
  const { proto, origin: expectedOrigin } = resolveRequestOrigin(req);
  if (UNSAFE_METHODS.has(method)) {
    const reqOrigin = req.headers.get('origin');
    const reqReferer = req.headers.get('referer');
    if (
      !originHeaderMatches(reqOrigin, expectedOrigin) ||
      (!reqOrigin && !originHeaderMatches(reqReferer, expectedOrigin))
    ) {
      return NextResponse.json({ error: 'csrf_failed' }, { status: 403 });
    }
  }

  const forwardHeaders = new Headers();
  for (const name of [
    'accept',
    'content-type',
    'cookie',
    'x-csrf-token',
    'x-requested-with',
    'origin',
    'referer',
  ]) {
    const val = req.headers.get(name);
    if (val) forwardHeaders.set(name, val);
  }

  let body: ArrayBuffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 0) body = buf;
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
    });
  } catch {
    return NextResponse.json({ error: 'network_error' }, { status: 502 });
  }

  const resHeaders = new Headers();
  for (const name of ['content-type', 'cache-control', 'x-content-type-options']) {
    const val = upstream.headers.get(name);
    if (val) resHeaders.set(name, val);
  }
  const isHttps = proto === 'https';
  for (const cookie of readSetCookies(upstream.headers)) {
    resHeaders.append('set-cookie', rewriteSetCookie(cookie, isHttps));
  }

  if (NO_BODY_STATUSES.has(upstream.status)) {
    return new NextResponse(null, { status: upstream.status, headers: resHeaders });
  }
  return new NextResponse(upstream.body, { status: upstream.status, headers: resHeaders });
}

export function GET(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
export function HEAD(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
export function POST(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
export function PUT(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
export function PATCH(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
export function DELETE(req: NextRequest, ctx: RouteContext) {
  return proxy(req, ctx);
}
