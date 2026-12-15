import { describe, expect, it } from 'vitest';
import { dotColours } from '../src/ui/dotField';
import { airStatus, type Reading } from '../src/quality';
import type { ReadingKey } from '../src/sensors';

const at = new Date('2026-12-15T12:00:00Z');
const readings = (v: Partial<Record<ReadingKey, number | null>>) => {
  const out = {} as Record<ReadingKey, Reading>;
  for (const key of ['pm2_5', 'tvoc', 'co2', 'humidity', 'temperature'] as ReadingKey[]) {
    const value = v[key] ?? null;
    out[key] = { key, value, reportedAt: value === null ? null : at, stale: value === null };
  }
  return out;
};
const count = (a: string[], c: string) => a.filter((x) => x === c).length;

describe('dotColours', () => {
  it('sizes the field by ratio and splits colours by each reading ratio', () => {
    const r = readings({ pm2_5: 12.5, tvoc: 0, co2: 1000, humidity: 40 });
    const cs = dotColours({ readings: r, status: airStatus(r) });
    expect(cs).toHaveLength(300); // ratio 1
    expect(count(cs, '#cffe4e')).toBe(50); // 0.5 / 3
    expect(count(cs, '#ec5eff')).toBe(0);
    expect(count(cs, '#4157ff')).toBe(100); // 1 / 3
    expect(count(cs, '#a9abfe')).toBe(150);
  });
  it('uses 60 grey dots when unknown', () => {
    const r = readings({});
    const cs = dotColours({ readings: r, status: airStatus(r) });
    expect(cs).toEqual(Array(60).fill('#e0e0e0'));
  });
  it('has 60 dots at ratio 0', () => {
    const r = readings({ pm2_5: 0, tvoc: 0, co2: 0 });
    expect(dotColours({ readings: r, status: airStatus(r) })).toEqual(Array(60).fill('#a9abfe'));
  });
});
