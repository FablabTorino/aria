import type { ReadingDef } from './sensors';

export interface Point {
  t: Date;
  v: number | null; // null = unknown/unavailable/non-numeric
}

const DAY_MS = 24 * 3600_000;

function toNumber(state: unknown): number | null {
  if (typeof state !== 'string' || state.trim() === '') return null;
  const n = Number(state);
  return Number.isFinite(n) ? n : null;
}

export function parseHistory(raw: unknown): Point[] {
  if (!Array.isArray(raw) || !Array.isArray(raw[0])) return [];
  const out: Point[] = [];
  for (const item of raw[0] as Record<string, unknown>[]) {
    const t = new Date((item?.last_changed ?? item?.last_updated) as string);
    if (Number.isNaN(t.getTime())) continue;
    out.push({ t, v: toNumber(item.state) });
  }
  return out;
}

export function timeWeightedMean(points: Point[], from: Date, to: Date): number | null {
  const f = from.getTime();
  const e = to.getTime();
  let sum = 0;
  let weight = 0;
  for (let i = 0; i < points.length; i++) {
    const v = points[i].v;
    if (v === null) continue;
    const start = Math.max(points[i].t.getTime(), f);
    const end = Math.min(i + 1 < points.length ? points[i + 1].t.getTime() : e, e);
    if (end <= start) continue;
    sum += v * (end - start);
    weight += end - start;
  }
  return weight > 0 ? sum / weight : null;
}

/** `hours` hourly means, oldest first. `offset` moves the window that many hours back. */
export function hourlyBars(points: Point[], now: Date, hours = 5, offset = 0): { hour: number; value: number | null }[] {
  const out: { hour: number; value: number | null }[] = [];
  const cur = new Date(now);
  cur.setMinutes(0, 0, 0);
  cur.setHours(cur.getHours() - offset);
  for (let k = hours - 1; k >= 0; k--) {
    const start = new Date(cur);
    start.setHours(start.getHours() - k);
    let end = new Date(start);
    end.setHours(end.getHours() + 1);
    if (k === 0 && offset === 0) end = now;
    out.push({ hour: start.getHours(), value: timeWeightedMean(points, start, end) });
  }
  return out;
}

export function trendSeries(points: Point[], now: Date): { t: Date; v: number }[] {
  const lo = now.getTime() - DAY_MS;
  const hi = now.getTime();
  const out: { t: Date; v: number }[] = [];
  // Carry the last state before the window in, clamped to its start.
  let before: Point | null = null;
  for (const p of points) {
    const t = p.t.getTime();
    if (t < lo) before = p;
    else if (t <= hi && p.v !== null) {
      if (before && before.v !== null && out.length === 0) out.push({ t: new Date(lo), v: before.v });
      before = null;
      out.push({ t: p.t, v: p.v });
    }
  }
  if (out.length === 0 && before && before.v !== null) out.push({ t: new Date(lo), v: before.v });
  return out;
}

export function summary(
  points: Point[],
  now: Date,
  def: ReadingDef,
): { current: number | null; best: number | null; average: number | null } {
  const current = points.length ? points[points.length - 1].v : null;
  const vals = trendSeries(points, now).map((p) => p.v);
  let best: number | null = null;
  if (vals.length) {
    if (def.better === 'target' && def.target !== undefined) {
      const tg = def.target;
      best = vals.reduce((a, b) => (Math.abs(b - tg) < Math.abs(a - tg) ? b : a));
    } else {
      best = Math.min(...vals);
    }
  }
  const average = timeWeightedMean(points, new Date(now.getTime() - DAY_MS), now);
  return { current, best, average };
}
