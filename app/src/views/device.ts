import type { View } from '../router';
import { startLive, type LiveSnapshot } from '../live';
import { formatValue } from '../quality';
import { READINGS, type ReadingKey } from '../sensors';
import { ICON, el, newestReportedAt } from '../ui/dom';
import { showTokenPrompt } from './tokenPrompt';
import { clearToken } from '../ha';

const AUTH_MSG = 'Token rejected by Home Assistant. Paste a new one.';

const link = (href: string, cls: string) => {
  const a = el('a', cls);
  a.href = href;
  return a;
};

function forgetToken(): HTMLElement {
  const a = link('#/device', 'forget-token');
  a.textContent = 'Forget token';
  a.addEventListener('click', (e) => {
    e.preventDefault();
    clearToken();
    location.reload();
  });
  return a;
}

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

  const newest = newestReportedAt(s.readings);
  const mins = newest ? Math.max(0, Math.round((s.checkedAt.getTime() - newest.getTime()) / 60000)) : null;

  const air = el('section', 'device-air');
  air.append(el('div', 'device-img'));
  const info = el('div', 'device-air-info');
  const lvl = s.status.level;
  const chip = el(
    'span',
    'device-chip' + (lvl === 'good' ? '' : lvl === 'unknown' ? ' none' : ' warn'),
    lvl === 'good' ? 'SAFE TO PRINT' : lvl === 'unknown' ? 'NO DATA' : 'AIR THE ROOM',
  );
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
    const row = el('div', 'device-module');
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
  const back = link('#/', 'home-icon');
  back.setAttribute('aria-label', 'Back');
  back.innerHTML = ICON.back;
  topbar.append(back);
  page.append(topbar);
  root.append(page);
  if (!import.meta.env.DEV) root.append(forgetToken());

  const stop = startLive((s) => {
    if (s.error === 'auth') {
      showTokenPrompt(AUTH_MSG);
      return;
    }
    render(page, s);
  });
  return stop;
};
