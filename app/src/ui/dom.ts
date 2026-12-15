import type { Reading } from '../quality';
import { CARD_KEYS, type ReadingKey } from '../sensors';

export const svg = (body: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICON = {
  back: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  profile: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
  up: svg('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 16),
  chevron: svg('<path d="m7 14 5-5 5 5"/>', 16),
};

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export function newestReportedAt(readings: Record<ReadingKey, Reading>, keys: ReadingKey[] = CARD_KEYS): Date | null {
  const times = keys.map((k) => readings[k].reportedAt?.getTime()).filter((t): t is number => t != null);
  return times.length ? new Date(Math.max(...times)) : null;
}
