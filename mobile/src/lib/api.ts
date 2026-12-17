import { storage } from './storage';
import type { User } from './types';

const DEFAULT_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const KEYS = { url: 'socallpost.apiUrl', access: 'socallpost.access', refresh: 'socallpost.refresh' };

let baseUrl = DEFAULT_URL;
let accessToken: string | null = null;
let refreshToken: string | null = null;
let onSignedOut: () => void = () => {};

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: { message: string }[]) {
    super(message);
  }
}

export const api = {
  get baseUrl() {
    return baseUrl;
  },
  defaultUrl: DEFAULT_URL,

  async init() {
    baseUrl = (await storage.get(KEYS.url)) || DEFAULT_URL;
    accessToken = await storage.get(KEYS.access);
    refreshToken = await storage.get(KEYS.refresh);
    return Boolean(refreshToken);
  },

  async setBaseUrl(url: string) {
    baseUrl = url.trim().replace(/\/$/, '') || DEFAULT_URL;
    await storage.set(KEYS.url, baseUrl);
  },

  onSignedOut(fn: () => void) {
    onSignedOut = fn;
  },

  async saveSession(s: { accessToken: string; refreshToken: string }) {
    accessToken = s.accessToken;
    refreshToken = s.refreshToken;
    await storage.set(KEYS.access, s.accessToken);
    await storage.set(KEYS.refresh, s.refreshToken);
  },

  async clearSession() {
    const rt = refreshToken;
    accessToken = refreshToken = null;
    await storage.remove(KEYS.access);
    await storage.remove(KEYS.refresh);
    if (rt) fetch(`${baseUrl}/api/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) }).catch(() => {});
  },

  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string, body?: unknown) => request<T>('DELETE', path, body),
};

let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshToken) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${baseUrl}/api/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
      if (!res.ok) return false;
      const data = (await res.json()) as { accessToken: string; refreshToken: string; user: User };
      await api.saveSession(data);
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

async function request<T>(method: string, path: string, body?: unknown, retried = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, `Can't reach the Socallpost server at ${baseUrl}. Check your connection or the server address in Settings.`);
  }

  if (res.status === 401 && !retried && !path.startsWith('/api/auth/')) {
    if (await refreshSession()) return request<T>(method, path, body, true);
    await api.clearSession();
    onSignedOut();
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`, data.details);
  return data as T;
}
