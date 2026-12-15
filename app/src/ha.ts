import { parseHistory, type Point } from './stats';
import type { HaState } from './quality';

export const TOKEN_KEY = 'airo.haToken';
// Set at build time (HA_URL). Empty in dev: the dev server proxies /api.
const HA_BASE: string = import.meta.env.VITE_HA_URL ?? '';
export class AuthError extends Error {}

const hasStorage = () => typeof localStorage !== 'undefined';
export function getToken(): string | null {
  return hasStorage() ? localStorage.getItem(TOKEN_KEY) : null;
}
export function setToken(t: string): void {
  if (hasStorage()) localStorage.setItem(TOKEN_KEY, t);
}
export function clearToken(): void {
  if (hasStorage()) localStorage.removeItem(TOKEN_KEY);
}

async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  const token = getToken();
  const res = await fetchFn(url, {
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401) {
    clearToken();
    throw new AuthError('Unauthorized');
  }
  if (!res.ok) throw new Error(`HA request failed: ${res.status}`);
  return res.json();
}

export async function fetchStates(fetchFn: typeof fetch = (...a) => fetch(...a)): Promise<HaState[]> {
  return (await getJson(`${HA_BASE}/api/states`, fetchFn)) as HaState[];
}

export async function fetchHistory(
  entityId: string,
  now: Date,
  fetchFn: typeof fetch = (...a) => fetch(...a),
): Promise<Point[]> {
  const from = new Date(now.getTime() - 24 * 3600_000);
  const url = `${HA_BASE}/api/history/period/${from.toISOString()}?filter_entity_id=${encodeURIComponent(entityId)}&minimal_response&no_attributes`;
  return parseHistory(await getJson(url, fetchFn));
}
