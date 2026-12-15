import { READINGS, type ReadingDef, type ReadingKey } from './sensors';

export const STALE_MS = 180_000;

export interface HaState {
  entity_id: string;
  state: string;
  last_reported?: string;
  last_updated: string;
}
export interface Reading {
  key: ReadingKey;
  value: number | null;
  reportedAt: Date | null;
  stale: boolean;
}
export type Level = 'good' | 'fair' | 'saturated' | 'unknown';
export interface Status {
  level: Level;
  ratio: number;
  worst: ReadingKey | null;
  title: string;
  advice: string;
}

export function toReading(
  def: ReadingDef,
  s: HaState | undefined,
  now: Date,
  boardReportedAt?: Date | null,
): Reading {
  if (!s) return { key: def.key, value: null, reportedAt: null, stale: true };
  const reportedAt =
    boardReportedAt !== undefined
      ? (boardReportedAt ?? new Date(NaN))
      : new Date(s.last_reported ?? s.last_updated);
  const age = now.getTime() - reportedAt.getTime();
  const stale = Number.isNaN(age) || age > STALE_MS;
  const n = s.state.trim() === '' ? NaN : Number(s.state);
  const value = stale || !Number.isFinite(n) ? null : n;
  return { key: def.key, value, reportedAt: Number.isNaN(age) ? null : reportedAt, stale };
}

export function readingsFrom(states: HaState[], now: Date): Record<ReadingKey, Reading> {
  const out = {} as Record<ReadingKey, Reading>;
  const byId = new Map(states.map((s) => [s.entity_id, s]));
  // HA only advances last_reported on these sensors when the value changes,
  // so freshness is the newest report across the whole board.
  let boardReportedAt: Date | null = null;
  for (const def of Object.values(READINGS)) {
    const s = byId.get(def.entityId);
    if (!s) continue;
    const t = new Date(s.last_reported ?? s.last_updated);
    if (!Number.isNaN(t.getTime()) && (!boardReportedAt || t > boardReportedAt)) boardReportedAt = t;
  }
  for (const def of Object.values(READINGS)) {
    out[def.key] = toReading(def, byId.get(def.entityId), now, boardReportedAt);
  }
  return out;
}

const COPY: Record<Level, { title: string; advice: string }> = {
  good: { title: 'Good air', advice: 'Safe to print.' },
  fair: { title: 'Stale air', advice: 'Open a window soon.' },
  saturated: { title: 'Saturated air', advice: 'Stop printing and air the room now.' },
  unknown: { title: 'No data', advice: "The sensor hasn't reported in the last 3 minutes." },
};

export function airStatus(r: Record<ReadingKey, Reading>): Status {
  let ratio = -1;
  let worst: ReadingKey | null = null;
  for (const def of Object.values(READINGS)) {
    const rd = r[def.key];
    if (def.threshold === null || rd.stale || rd.value === null) continue;
    const x = rd.value / def.threshold;
    if (x > ratio) {
      ratio = x;
      worst = def.key;
    }
  }
  if (worst === null) return { level: 'unknown', ratio: 0, worst: null, ...COPY.unknown };
  const level: Level = ratio < 0.7 ? 'good' : ratio < 1 ? 'fair' : 'saturated';
  return { level, ratio: Math.min(1, Math.max(0, ratio)), worst, ...COPY[level] };
}

export function formatValue(def: ReadingDef, v: number | null): string {
  return v === null ? '—' : v.toFixed(def.decimals);
}
