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
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', 18),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', 18),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 18),
  locate: svg('<path d="M20 4 4 11l7 2 2 7 7-16Z"/>', 18),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', 18),
  pin: svg('<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>', 16),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 16),
  check: svg('<path d="m6.5 12.5 3.5 3.5 7.5-8"/>', 14),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/>', 12),
  dropper: svg('<path d="m14 6 4 4M5 19l1.5-.5L16 9l-1-1-9.5 9.5L5 19ZM15 5l1.5-1.5a2 2 0 0 1 3 3L18 8"/>', 18),
  recal: svg('<circle cx="12" cy="12" r="8.5" stroke-dasharray="3 2.4"/><path d="M8.5 13.5 12 10l3.5 3.5"/>', 20),
  star: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.7 6 6.5.6-4.9 4.3 1.5 6.4L12 16.8l-5.8 3.3 1.5-6.4-4.9-4.3 6.5-.6Z" fill="#cffe4e" stroke="#4a5a1a" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
  wifi: `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#2ec4c4" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 12.5a7.8 7.8 0 0 1 11 0M9.5 15.5a3.6 3.6 0 0 1 5 0"/><circle cx="12" cy="18.5" r=".6" fill="#2ec4c4"/></svg>`,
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
