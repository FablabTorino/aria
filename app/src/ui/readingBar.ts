import type { ReadingDef } from '../sensors';

/** Thin track with a fill from 0 to 1. */
export function bar(fraction: number, color: string): HTMLElement {
  const track = document.createElement('div');
  track.className = 'bar';
  const fill = document.createElement('div');
  fill.className = 'bar-fill';
  fill.style.width = `${Math.min(1, Math.max(0, fraction)) * 100}%`;
  fill.style.background = color;
  track.append(fill);
  return track;
}

/** Fill = min(1, value/threshold), or value/100 without a threshold (humidity). */
export function readingFraction(def: ReadingDef, value: number | null): number {
  if (value === null) return 0;
  return Math.min(1, Math.max(0, value / (def.threshold ?? 100)));
}

export function readingBar(def: ReadingDef, value: number | null): HTMLElement {
  return bar(readingFraction(def, value), def.color);
}
