import { describe, expect, it, vi } from 'vitest';
import { AuthError } from '../src/ha';
import { POLL_MS, startLive, type LiveSnapshot } from '../src/live';

const iso = (d: Date) => d.toISOString();
function setup(first?: (f: ReturnType<typeof vi.fn>) => void) {
  let now = new Date('2026-12-15T12:00:00Z');
  let tick: () => void = () => {};
  const setIntervalFn = vi.fn((cb: () => void, ms: number) => {
    tick = cb;
    expect(ms).toBe(POLL_MS);
    return 1 as any;
  });
  const clearIntervalFn = vi.fn();
  const updates: LiveSnapshot[] = [];
  const fetchStates = vi.fn();
  first?.(fetchStates);
  const stop = startLive((s) => updates.push(s), {
    fetchStates: fetchStates as any,
    now: () => now,
    setInterval: setIntervalFn as any,
    clearInterval: clearIntervalFn as any,
  });
  return { updates, fetchStates, clearIntervalFn, stop, tick: () => tick(), advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('startLive', () => {
  it('goes stale on network error and stops on auth', async () => {
    const s = setup((f) =>
      f.mockResolvedValueOnce([
        { entity_id: 'sensor.aria_co2', state: '604', last_reported: iso(new Date('2026-12-15T12:00:00Z')), last_updated: '2026-12-15T12:00:00Z' },
      ]),
    );
    await flush();
    expect(s.updates[0].error).toBeNull();
    expect(s.updates[0].readings.co2.value).toBe(604);

    s.fetchStates.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    s.advance(4 * 60_000);
    s.tick();
    await flush();
    const u = s.updates[1];
    expect(u.error).toBe('network');
    expect(u.readings.co2.stale).toBe(true);
    expect(u.status.level).toBe('unknown');

    s.fetchStates.mockRejectedValueOnce(new AuthError('no'));
    s.tick();
    await flush();
    expect(s.updates[2].error).toBe('auth');
    expect(s.clearIntervalFn).toHaveBeenCalled();
  });
  it('skips overlapping ticks and silences after stop', async () => {
    let res: (v: any) => void = () => {};
    const s = setup((f) => f.mockImplementation(() => new Promise((r) => (res = r))));
    s.tick();
    expect(s.fetchStates).toHaveBeenCalledTimes(1);
    s.stop();
    res([]);
    await flush();
    expect(s.updates).toHaveLength(0);
  });
});
