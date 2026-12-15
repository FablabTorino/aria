import { describe, expect, it } from 'vitest';
import { hourlyBars, parseHistory, summary, timeWeightedMean, trendSeries, type Point } from '../src/stats';
import { READINGS } from '../src/sensors';

const d = (h: number, m = 0, day = 15) => new Date(2026, 11, day, h, m);
const p = (t: Date, v: number | null): Point => ({ t, v });

describe('parseHistory', () => {
  it('parses real HA shape', () => {
    const raw = [[
      { entity_id: 'sensor.aria_co2', state: 'unknown', attributes: {}, last_changed: '2026-12-15T10:40:10.603162+00:00', last_updated: 'x' },
      { state: 'unavailable', last_changed: '2026-12-15T10:42:10.583890+00:00' },
      { state: '604', last_changed: '2026-12-15T11:07:27.810046+00:00' },
      { state: '650', last_changed: '2026-12-15T11:08:27.810046+00:00' },
    ]];
    const pts = parseHistory(raw);
    expect(pts.map((x) => x.v)).toEqual([null, null, 604, 650]);
    expect(pts[2].t.toISOString()).toBe('2026-12-15T11:07:27.810Z');
  });
  it('handles empty', () => {
    expect(parseHistory([])).toEqual([]);
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory([[]])).toEqual([]);
  });
  it('empty-string state is null', () => {
    expect(parseHistory([[{ state: '', last_changed: '2026-12-15T10:00:00Z' }]])[0].v).toBeNull();
  });
});

describe('timeWeightedMean', () => {
  it('weights by duration', () => {
    const pts = [p(d(12, 0), 600), p(d(12, 10), 900)];
    expect(timeWeightedMean(pts, d(12, 0), d(12, 30))).toBe(800);
  });
  it('excludes null segments', () => {
    const pts = [p(d(12, 0), 600), p(d(12, 10), null), p(d(12, 20), 900)];
    expect(timeWeightedMean(pts, d(12, 0), d(12, 30))).toBe(750);
  });
  it('only nulls -> null', () => {
    expect(timeWeightedMean([p(d(12, 0), null)], d(12, 0), d(12, 30))).toBeNull();
    expect(timeWeightedMean([], d(12, 0), d(12, 30))).toBeNull();
  });
  it('point before window carries in; time before first point is no data', () => {
    expect(timeWeightedMean([p(d(11, 0), 500)], d(12, 0), d(12, 30))).toBe(500);
    expect(timeWeightedMean([p(d(12, 20), 500)], d(12, 0), d(12, 30))).toBe(500);
  });
});

describe('hourlyBars', () => {
  it('5 entries, oldest first, current hour only', () => {
    const bars = hourlyBars([p(d(12, 5), 700)], d(12, 30));
    expect(bars).toHaveLength(5);
    expect(bars.map((b) => b.hour)).toEqual([8, 9, 10, 11, 12]);
    expect(bars.slice(0, 4).every((b) => b.value === null)).toBe(true);
    expect(bars[4].value).toBe(700);
  });
  it('carries earlier value through earlier slots', () => {
    const bars = hourlyBars([p(d(10, 30), 400)], d(12, 30), 3);
    expect(bars.map((b) => b.value)).toEqual([400, 400, 400]);
  });
  it('offset shifts the window back by whole hours, last slot a full hour', () => {
    const pts = [p(d(5), 100), p(d(6, 30), 300), p(d(7), 500), p(d(12, 5), 700)];
    const bars = hourlyBars(pts, d(12, 30), 3, 5);
    expect(bars.map((b) => b.hour)).toEqual([5, 6, 7]);
    expect(bars.map((b) => b.value)).toEqual([100, 200, 500]);
  });
});

describe('summary', () => {
  const now = d(12, 30);
  it('co2 lower', () => {
    const s = summary([p(d(10), 700), p(d(11), 500), p(d(12), 900)], now, READINGS.co2);
    expect(s.best).toBe(500);
    expect(s.current).toBe(900);
    expect(s.average).not.toBeNull();
  });
  it('humidity target', () => {
    const s = summary([p(d(10), 30), p(d(11), 47), p(d(12), 60)], now, READINGS.humidity);
    expect(s.best).toBe(47);
  });
  it('empty', () => {
    expect(summary([], now, READINGS.co2)).toEqual({ current: null, best: null, average: null });
  });
  it('best ignores points that stopped holding before 24h ago', () => {
    const s = summary([p(d(8, 0, 13), 100), p(d(9, 0, 13), null), p(d(12), 800)], now, READINGS.co2);
    expect(s.best).toBe(800);
  });
});

describe('trendSeries', () => {
  it('drops nulls and old points', () => {
    const now = d(12, 30);
    const out = trendSeries([p(d(8, 0, 13), 1), p(d(9, 0, 13), null), p(d(9), null), p(d(10), 2), p(d(12), 3)], now);
    expect(out.map((x) => x.v)).toEqual([2, 3]);
  });
  it('carries the last point before the window in, clamped to window start', () => {
    const now = d(12, 30);
    const lo = new Date(now.getTime() - 24 * 3600_000);
    const out = trendSeries([p(new Date(lo.getTime() - 3600_000), 7), p(d(10), 9)], now);
    expect(out.map((x) => x.v)).toEqual([7, 9]);
    expect(out[0].t.getTime()).toBe(lo.getTime());
  });
  it('keeps a steady sensor whose only point is the window-start state', () => {
    const now = d(12, 30);
    const out = trendSeries([p(new Date(now.getTime() - 24 * 3600_000 - 500), 5)], now);
    expect(out).toHaveLength(1);
    expect(summary([p(new Date(now.getTime() - 24 * 3600_000 - 500), 5)], now, READINGS.co2).best).toBe(5);
  });
  it('does not carry a null point', () => {
    const now = d(12, 30);
    const out = trendSeries([p(new Date(now.getTime() - 25 * 3600_000), null), p(d(10), 2)], now);
    expect(out.map((x) => x.v)).toEqual([2]);
  });
});
