// Small fetch wrapper: adds the token, parses JSON, turns API errors into readable messages,
// and rides out a cold start of the free API server (Render sleeps when idle).
const TOKEN_KEY = 'dexa.token';

/** API origin. Empty or unset means same origin (/api), as with Docker Compose and the single-container build. */
export const API_BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`;

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* private mode */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

// "Server is waking up" state, shown by <ServerStatus />.
type WakeListener = (waking: boolean) => void;
const wakeListeners = new Set<WakeListener>();
let wakingRequests = 0;
const setWaking = (delta: number) => {
  wakingRequests = Math.max(0, wakingRequests + delta);
  wakeListeners.forEach((l) => l(wakingRequests > 0));
};
export const onServerWaking = (l: WakeListener) => { wakeListeners.add(l); return () => { wakeListeners.delete(l); }; };

const COLD_STATUS = [502, 503, 504];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetch that retries while the server is starting: network errors and 502/503/504, for up to ~90 s. */
async function fetchWaking(url: string, init: RequestInit, retry: boolean): Promise<Response> {
  const started = Date.now();
  let waking = false;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(url, init);
        if (!retry || !COLD_STATUS.includes(res.status) || Date.now() - started > 90_000) return res;
      } catch (e) {
        if (!retry || Date.now() - started > 90_000) throw e;
      }
      if (!waking) { waking = true; setWaking(1); }
      await sleep(Math.min(1000 * 2 ** attempt, 8000));
    }
  } finally {
    if (waking) setWaking(-1);
  }
}

/**
 * Calls the API. GET requests (and calls marked `retry`) wait out a cold start; other writes do not retry,
 * so a clock-in is never sent twice.
 */
export async function api<T>(path: string, init: RequestInit & { retry?: boolean } = {}): Promise<T> {
  const { retry, ...req } = init;
  const headers = new Headers(req.headers);
  const token = tokenStore.get();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (req.body && !(req.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const method = (req.method ?? 'GET').toUpperCase();
  let res: Response;
  try { res = await fetchWaking(`${API_BASE}${path}`, { ...req, headers }, retry ?? method === 'GET'); }
  catch { throw new ApiError(0, 'Cannot reach the server. Check your internet connection and try again. Nothing was saved.'); }
  const body = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    const msg = Array.isArray(body?.message) ? body.message.join('. ') : body?.message;
    // Say what happened and what to do next (Nielsen #9), never a bare status code.
    const fallback = res.status === 413 ? 'The photo is too large. Use a photo under 5 MB.'
      : res.status >= 500 ? 'Something went wrong on our side. Try again in a minute; if it keeps happening, tell HR.'
      : `The request could not be completed (${res.status}). Try again.`;
    throw new ApiError(res.status, res.status >= 500 || !msg ? fallback : msg);
  }
  return body as T;
}

/** Wakes the API in the background (sign-in page), so the first real request is fast. */
export const warmUp = () => api('/health').catch(() => undefined);

export const qs = (params: Record<string, unknown>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};
