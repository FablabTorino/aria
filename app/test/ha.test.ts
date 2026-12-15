import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthError, TOKEN_KEY, clearToken, fetchHistory, fetchStates, getToken, setToken } from '../src/ha';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

const resp = (status: number, body: unknown = []) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe('ha client', () => {
  it('sends bearer token and hits /api/states', async () => {
    setToken('abc');
    const f = vi.fn(async () => resp(200, [{ entity_id: 'x' }]));
    const r = await fetchStates(f as any);
    expect(r).toHaveLength(1);
    const [url, init] = f.mock.calls[0] as any[];
    expect(url).toBe('/api/states');
    expect(init.headers.Authorization).toBe('Bearer abc');
    expect(store.get(TOKEN_KEY)).toBe('abc');
  });
  it('sends no Authorization without token', async () => {
    const f = vi.fn(async () => resp(200));
    await fetchStates(f as any);
    const init = (f.mock.calls[0] as any[])[1];
    expect(init?.headers?.Authorization).toBeUndefined();
  });
  it('401 clears token and throws AuthError', async () => {
    setToken('abc');
    await expect(fetchStates((async () => resp(401)) as any)).rejects.toBeInstanceOf(AuthError);
    expect(getToken()).toBeNull();
  });
  it('500 throws plain Error', async () => {
    const p = fetchStates((async () => resp(500)) as any);
    await expect(p).rejects.toThrow(Error);
    await p.catch((e) => expect(e).not.toBeInstanceOf(AuthError));
  });
  it('passes an abort signal to fetch', async () => {
    const f = vi.fn(async () => resp(200));
    await fetchStates(f as any);
    expect((f.mock.calls[0] as any[])[1].signal).toBeInstanceOf(AbortSignal);
  });
  it('clearToken removes it', () => {
    setToken('a');
    clearToken();
    expect(getToken()).toBeNull();
  });
  it('fetchHistory builds URL and parses', async () => {
    const f = vi.fn(async () =>
      resp(200, [[{ state: '5', last_changed: '2026-12-15T10:00:00Z' }]]),
    );
    const now = new Date('2026-12-15T12:00:00Z');
    const pts = await fetchHistory('sensor.aria_co2', now, f as any);
    const url = (f.mock.calls[0] as any[])[0] as string;
    expect(url).toContain('/api/history/period/2026-12-14T12:00:00.000Z');
    expect(url).toContain('filter_entity_id=sensor.aria_co2');
    expect(url).toContain('minimal_response');
    expect(pts).toHaveLength(1);
    expect(pts[0].v).toBe(5);
  });
});
