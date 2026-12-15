import { describe, it, expect } from 'vitest';
import { READINGS } from '../src/sensors';
import { toReading, readingsFrom, airStatus, formatValue, type HaState } from '../src/quality';

const now = new Date('2026-12-15T12:00:00Z');
const ago = (s: number) => new Date(now.getTime() - s * 1000).toISOString();
const st = (entity_id: string, state: string, age = 10): HaState => ({
  entity_id, state, last_reported: ago(age), last_updated: ago(age),
});
const all = (v: Record<string, string>, age = 10) =>
  readingsFrom(
    [
      st('sensor.aria_pm2_5', v.pm2_5 ?? '1', age),
      st('sensor.aria_tvoc', v.tvoc ?? '1', age),
      st('sensor.aria_co2', v.co2 ?? '1', age),
      st('sensor.aria_umidita', v.humidity ?? '40', age),
      st('sensor.aria_temperatura', v.temperature ?? '21', age),
    ],
    now,
  );

describe('toReading', () => {
  it('parses a fresh value', () => {
    const r = toReading(READINGS.co2, st('sensor.aria_co2', '604', 60), now);
    expect(r.value).toBe(604);
    expect(r.stale).toBe(false);
  });
  it('is stale after 181 s', () => {
    const r = toReading(READINGS.co2, st('sensor.aria_co2', '604', 181), now);
    expect(r.value).toBeNull();
    expect(r.stale).toBe(true);
  });
  it('falls back to last_updated', () => {
    const s: HaState = { entity_id: 'sensor.aria_co2', state: '604', last_updated: ago(10) };
    expect(toReading(READINGS.co2, s, now).stale).toBe(false);
    const old: HaState = { ...s, last_updated: ago(200) };
    expect(toReading(READINGS.co2, old, now).stale).toBe(true);
  });
  it.each(['unknown', 'unavailable', ''])('%j gives null', (v) => {
    expect(toReading(READINGS.co2, st('sensor.aria_co2', v), now).value).toBeNull();
  });
  it('missing state is null and stale', () => {
    const r = toReading(READINGS.co2, undefined, now);
    expect(r.value).toBeNull();
    expect(r.stale).toBe(true);
  });
});

describe('readingsFrom board freshness', () => {
  it('judges freshness by the newest report across the board', () => {
    const r = readingsFrom([st('sensor.aria_pm2_5', '16.6', 300), st('sensor.aria_co2', '431', 30)], now);
    expect(r.pm2_5.value).toBe(16.6);
    expect(r.pm2_5.stale).toBe(false);
    expect(r.pm2_5.reportedAt).toEqual(new Date(ago(30)));
  });
  it('marks everything stale when the whole board is silent', () => {
    const r = all({}, 240);
    expect(Object.values(r).every((x) => x.stale)).toBe(true);
    expect(airStatus(r).level).toBe('unknown');
  });
  it('keeps non-numeric states null even when the board is fresh', () => {
    const r = readingsFrom([st('sensor.aria_pm2_5', 'unavailable', 10), st('sensor.aria_co2', '431', 10)], now);
    expect(r.pm2_5.value).toBeNull();
  });
});

describe('board freshness over every board entity', () => {
  const stMs = (id: string, state: string, ageMs: number): HaState => {
    const t = new Date(now.getTime() - ageMs).toISOString();
    return { entity_id: id, state, last_reported: t, last_updated: t };
  };
  it('takes freshness from pm10 alone', () => {
    const r = readingsFrom([st('sensor.aria_co2', '431', 600), st('sensor.aria_pm10', '3', 20)], now);
    expect(r.co2.stale).toBe(false);
    expect(r.co2.value).toBe(431);
  });
  it('takes freshness from eco2 alone', () => {
    const r = readingsFrom([st('sensor.aria_co2', '431', 600), st('sensor.aria_eco2', '400', 20)], now);
    expect(r.co2.stale).toBe(false);
  });
  it('ignores other boards sharing the aria_ prefix', () => {
    const r = readingsFrom([st('sensor.aria_co2', '431', 600), st('sensor.aria_esp32_uptime', '1', 5), st('sensor.aria_scd40_co2', '9', 5)], now);
    expect(r.co2.stale).toBe(true);
  });
  it('a missing entity is stale while the board is fresh', () => {
    const r = readingsFrom([st('sensor.aria_co2', '431', 10)], now);
    expect(r.tvoc.stale).toBe(true);
    expect(r.tvoc.value).toBeNull();
    expect(r.co2.stale).toBe(false);
  });
  it('is stale when every timestamp is invalid', () => {
    const bad = (id: string): HaState => ({ entity_id: id, state: '5', last_reported: 'garbage', last_updated: 'nope' });
    const r = readingsFrom([bad('sensor.aria_co2'), bad('sensor.aria_pm10')], now);
    expect(r.co2.stale).toBe(true);
    expect(r.co2.value).toBeNull();
    expect(r.co2.reportedAt).toBeNull();
  });
  it('exactly 180 s is fresh, 180 001 ms is stale', () => {
    expect(readingsFrom([stMs('sensor.aria_co2', '431', 180_000)], now).co2.stale).toBe(false);
    expect(readingsFrom([stMs('sensor.aria_co2', '431', 180_001)], now).co2.stale).toBe(true);
  });
});

describe('airStatus', () => {
  it('co2 999 is fair', () => {
    const s = airStatus(all({ co2: '999' }));
    expect(s.level).toBe('fair');
    expect(s.ratio).toBeCloseTo(0.999, 10);
    expect(s.title).toBe('Stale air');
  });
  it('co2 1000 is saturated', () => {
    const s = airStatus(all({ co2: '1000' }));
    expect(s.level).toBe('saturated');
    expect(s.worst).toBe('co2');
  });
  it('pm2_5 30 clamps to 1', () => {
    const s = airStatus(all({ pm2_5: '30' }));
    expect(s.ratio).toBe(1);
    expect(s.level).toBe('saturated');
  });
  it('10% is good', () => {
    const s = airStatus(all({ pm2_5: '2.5', tvoc: '66', co2: '100' }));
    expect(s.level).toBe('good');
    expect(s.advice).toBe('Safe to print.');
  });
  it('all stale is unknown', () => {
    const s = airStatus(all({}, 500));
    expect(s.level).toBe('unknown');
    expect(s.ratio).toBe(0);
    expect(s.worst).toBeNull();
    expect(s.title).toBe('No data');
  });
  it('humidity alone does not matter', () => {
    expect(airStatus(all({ humidity: '90' })).level).toBe('good');
  });
});

describe('formatValue', () => {
  it('rounds', () => expect(formatValue(READINGS.co2, 604.4)).toBe('604'));
  it('null is a dash', () => expect(formatValue(READINGS.co2, null)).toBe('—'));
});
