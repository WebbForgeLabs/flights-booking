import { NextRequest, NextResponse } from 'next/server';
import { buildCsp, buildSecurityHeaders } from './lib/security-headers';

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const isDev = process.env.NODE_ENV !== 'production';
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', csp);
  for (const { key, value } of buildSecurityHeaders(!isDev)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: ['/((?!bff/|_next/static|_next/image|favicon.ico).*)'],
};
