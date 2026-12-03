import { NextRequest, NextResponse } from 'next/server';
import {
  ALLOWED_ROOTS,
  NO_BODY_STATUSES,
  UNSAFE_METHODS,
  fetchUpstream,
  readSetCookies,
  rewriteSetCookie,
} from '../../../lib/proxy-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ path: string[] }> };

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

  const upstream = await fetchUpstream({
    segments,
    search: req.nextUrl.search,
    method,
    headers: forwardHeaders,
    body,
  });
  if (!upstream.ok) {
    const status = upstream.error === 'network_error' ? 502 : 404;
    return NextResponse.json(
      { error: upstream.error === 'network_error' ? 'network_error' : 'not_found' },
      { status }
    );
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

  if (NO_BODY_STATUSES.has(upstream.status) || upstream.body === null) {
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
