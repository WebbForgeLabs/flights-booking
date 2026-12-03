const CSRF_COOKIE = 'fz_csrf';

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return part.slice(eq + 1).trim();
    }
  }
  return undefined;
}

function apiBase(): string {
  if (typeof window === 'undefined') {
    return (process.env.SERVER_API_URL ?? 'http://localhost:3022').replace(/\/+$/, '');
  }
  // why: Zephyr/CF Assets returns 1003 for /api/* on preview hosts; BFF lives under /bff.
  return '/bff';
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (!headers.has('accept')) headers.set('accept', 'application/json');
  if (UNSAFE.has(method)) {
    const csrf = readCookie(CSRF_COOKIE);
    if (csrf) headers.set('x-csrf-token', csrf);
    headers.set('x-requested-with', 'fetch');
  }
  const url = `${apiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  return fetch(url, {
    ...init,
    method,
    headers,
    credentials: 'same-origin',
  });
}
