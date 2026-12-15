import type { View } from '../router';
import { startLive, type LiveSnapshot } from '../live';
import { formatValue } from '../quality';
import { CARD_KEYS, READINGS, type ReadingKey } from '../sensors';
import { tabbar } from '../ui/tabbar';
import { showTokenPrompt } from './tokenPrompt';

const AUTH_MSG = 'Token rejected by Home Assistant. Paste a new one.';

const svg = (body: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  back: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  profile: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const link = (href: string, cls: string) => {
  const a = el('a', cls);
  a.href = href;
  return a;
};

const MODULES = [
  { name: 'Particle module', spec: 'SDS011 · PM2.5, PM10', color: 'var(--blue)', fill: 70, life: '2 Y' },
  { name: 'CO₂ module', spec: 'SCD40 · CO₂, temp, RH', color: 'var(--lavender)', fill: 70, life: '' },
  { name: 'Gas module', spec: 'SGP30 · TVOC, eCO₂', color: 'var(--pink)', fill: 70, life: '' },
];

function tile(href: string, key: ReadingKey, label: string, color: string, value: HTMLElement) {
  const a = link(href, 'device-tile');
  const head = el('div', 'device-tile-head');
  const dot = el('span', 'home-dot');
  dot.style.background = color;
  head.append(dot, el('span', undefined, label));
  a.append(head, value);
  a.dataset.key = key;
  return a;
}

function val(num: string, unit: string) {
  const v = el('div', 'home-value');
  v.append(el('span', 'home-num', num), el('span', 'home-unit', unit));
  return v;
}

function render(page: HTMLElement, s: LiveSnapshot) {
  const offline = s.error !== null || s.status.level === 'unknown';
  const header = el('header', 'device-header');
  header.append(el('h1', 'device-title', 'My device'));
  const sub = el('p', 'device-sub');
  const dot = el('span', 'device-online');
  if (offline) dot.classList.add('off');
  sub.append(dot, offline ? 'Offline' : 'Online · Wi-Fi “Fablab” · Airò #1');
  header.append(sub);

  const times = CARD_KEYS.map((k) => s.readings[k].reportedAt?.getTime()).filter((t): t is number => t != null);
  const mins = times.length ? Math.max(0, Math.round((s.checkedAt.getTime() - Math.max(...times)) / 60000)) : null;
  const good = s.status.level === 'good';

  const air = el('section', 'device-air');
  air.append(el('div', 'device-img'));
  const info = el('div', 'device-air-info');
  const chip = el('span', 'device-chip' + (good ? '' : ' warn'), good ? 'SAFE TO PRINT' : 'AIR THE ROOM');
  info.append(
    el('p', 'device-air-label', 'AIR NOW'),
    el('h2', 'device-air-word', s.status.title.replace(/ air$/, '')),
    el('p', 'device-air-note', `Index from PM2.5, VOC, CO₂ · updated ${mins === null ? '—' : mins + ' min ago'}`),
    chip,
  );
  air.append(info);

  const tiles = (['pm2_5', 'tvoc', 'co2'] as const).map((k) => {
    const d = READINGS[k];
    return tile(`#/reading/${k}`, k, d.label, d.color, val(formatValue(d, s.readings[k].value), d.unit));
  });
  const t = READINGS.temperature;
  const h = READINGS.humidity;
  const th = el('div', 'home-value');
  th.append(
    el('span', 'home-num', `${formatValue(t, s.readings.temperature.value)}°`),
    el('span', 'home-num', '·'),
    el('span', 'home-num', formatValue(h, s.readings.humidity.value)),
    el('span', 'home-unit', h.unit),
  );
  const grid = el('div', 'device-grid');
  grid.append(...tiles, tile('#/reading/humidity', 'humidity', 'TEMP · HUMIDITY', 'var(--lime)', th));

  const sec = (label: string, right?: string) => {
    const r = el('div', 'device-sec');
    r.append(el('span', undefined, label));
    if (right) r.append(el('span', undefined, right));
    return r;
  };

  const mods = el('div', 'device-modules');
  for (const m of MODULES) {
    const row = link('#/sensor-info', 'device-module');
    const top = el('div', 'device-module-top');
    const name = el('span', 'device-module-name');
    const d = el('span', 'home-dot');
    d.style.background = m.color;
    name.append(d, m.name.toUpperCase());
    top.append(name, el('span', undefined, m.life));
    const track = el('div', 'bar');
    const fill = el('div', 'bar-fill');
    fill.style.width = m.fill + '%';
    fill.style.background = m.color;
    track.append(fill);
    row.append(top, el('p', 'device-module-spec', m.spec), track);
    mods.append(row);
  }

  page.replaceChildren(
    ...[page.querySelector('.device-topbar')!, header, air, sec('LIVE READINGS'), grid, sec('MODULES', 'END OF LIFE'), mods],
  );
}

export const device: View = (root) => {
  const page = el('div', 'device');
  const topbar = el('div', 'device-topbar');
  const back = link('#/profile', 'home-icon');
  back.setAttribute('aria-label', 'Back');
  back.innerHTML = ICON.back;
  const profile = link('#/profile', 'home-icon');
  profile.setAttribute('aria-label', 'Profile');
  profile.innerHTML = ICON.profile;
  topbar.append(back, profile);
  page.append(topbar);
  root.append(page, tabbar(null));

  const stop = startLive((s) => {
    if (s.error === 'auth') {
      showTokenPrompt(AUTH_MSG);
      return;
    }
    render(page, s);
  });
  return stop;
};
