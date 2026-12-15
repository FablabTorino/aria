import type { View } from '../router';
import type { LiveSnapshot } from '../live';
import { formatValue } from '../quality';
import { READINGS, type ReadingKey } from '../sensors';
import { MODULES } from '../modules';
import { bar } from '../ui/readingBar';
import { ICON, el, newestReportedAt } from '../ui/dom';
import { backLink, button, card, list, page, pageTitle, row, secLabel, segmented, toast, toggle, topbar } from '../ui/kit';
import { watchLive } from './watch';

const SWATCHES = ['var(--lime)', 'var(--blue)', 'var(--lavender)', 'var(--pink)'];

function tile(href: string, key: ReadingKey, label: string, color: string): { a: HTMLAnchorElement; value: HTMLElement } {
  const a = el('a', 'device-tile');
  a.href = href;
  const head = el('div', 'device-tile-head');
  const dot = el('span', 'home-dot');
  dot.style.background = color;
  head.append(dot, el('span', undefined, label));
  const value = el('div', 'home-value');
  a.append(head, value);
  a.dataset.key = key;
  return { a, value };
}

export const device: View = (root) => {
  const p = page('device');

  // Header and "Air now": live.
  const sub = el('p', 'page-sub device-sub');
  const onlineDot = el('span', 'device-online');
  const subText = el('span', undefined, '…');
  sub.append(onlineDot, subText);
  const head = pageTitle('My device');
  head.append(sub);

  const air = card('device-air');
  air.append(el('div', 'device-img'));
  const info = el('div', 'device-air-info');
  const word = el('h2', 'device-air-word', '—');
  const note = el('p', 'device-air-note');
  const chip = el('span', 'device-chip none', '…');
  info.append(el('p', 'device-air-label', 'AIR NOW'), word, note, chip, el('p', 'device-air-print', 'Last print: ventilated in 12 min'));
  air.append(info);

  // Live readings: the board's real sensors (CO₂ where the design has formaldehyde).
  const seeHistory = el('a', undefined, 'SEE HISTORY');
  seeHistory.href = '#/reading/pm2_5';
  const tiles = (['pm2_5', 'tvoc', 'co2'] as const).map((k) => {
    const d = READINGS[k];
    return { key: k, ...tile(`#/reading/${k}`, k, d.label, d.color) };
  });
  const th = tile('#/reading/humidity', 'humidity', 'TEMP · HUMIDITY', 'var(--lavender)');
  const grid = el('div', 'device-grid');
  grid.append(...tiles.map((t) => t.a), th.a);

  // Modules (mock life left), each opens its sensor info.
  const mods = card('device-modules');
  for (const m of MODULES) {
    const r = el('a', 'device-module');
    r.href = `#/sensor/${m.id}`;
    const top = el('div', 'device-module-top');
    const name = el('span', 'device-module-name');
    const d = el('span', 'home-dot');
    d.style.background = m.color;
    name.append(d, m.name.toUpperCase());
    top.append(name, el('span', undefined, m.lifeLabel));
    r.append(top, el('p', 'device-module-spec', m.spec), bar(m.lifeLeft, m.color));
    mods.append(r);
  }
  const replace = button('REPLACE PARTICLE MODULE', 'outline');
  replace.classList.add('wide');
  mods.append(replace);

  // Mock settings.
  const colors = card('device-colors');
  colors.append(el('p', 'card-label', 'ASSOCIATED COLOR'));
  const swatches = el('div', 'swatches');
  const sw = SWATCHES.map((c, i) => {
    const b = el('button', 'swatch' + (i === 0 ? ' active' : ''));
    b.type = 'button';
    b.style.background = c;
    b.setAttribute('aria-label', `Colour ${i + 1}`);
    b.addEventListener('click', () => sw.forEach((x) => x.classList.toggle('active', x === b)));
    return b;
  });
  const picker = el('button', 'swatch picker');
  picker.type = 'button';
  picker.setAttribute('aria-label', 'Pick a colour');
  picker.innerHTML = ICON.dropper;
  picker.addEventListener('click', () => toast());
  swatches.append(...sw, picker);
  colors.append(swatches);

  const share = card('device-share');
  share.append(row('SHARE ON PUBLIC MAP', { sub: 'Your readings help map the air in public places.', right: toggle(true, 'Share on public map'), arrow: false }));

  const remove = el('a', 'link-under', 'REMOVE DEVICE');
  remove.href = '#';
  remove.addEventListener('click', (e) => {
    e.preventDefault();
    toast();
  });

  p.append(
    topbar(backLink('#/profile'), null),
    head,
    air,
    secLabel('LIVE READINGS', seeHistory),
    grid,
    secLabel('MODULES', 'END OF LIFE'),
    mods,
    colors,
    secLabel('HOW YOU USE IT'),
    segmented(['AT HOME', 'ON THE GO'], 0),
    share,
    secLabel('DEVICE'),
    list(
      row('WI-FI', { value: 'Fablab' }),
      row('FIRMWARE', { value: 'v1.2 · up to date' }),
      row('CALIBRATION', { value: '3 days ago' }),
      row('NAME', { value: 'Airò #1' }),
    ),
    remove,
  );
  root.append(p);

  const val = (box: HTMLElement, num: string, unit: string) =>
    box.replaceChildren(el('span', 'home-num', num), el('span', 'home-unit', unit));

  const render = (s: LiveSnapshot) => {
    const offline = s.error !== null || s.status.level === 'unknown';
    onlineDot.classList.toggle('off', offline);
    subText.textContent = offline ? 'Offline · Airò #1' : 'Online · Wi-Fi “Fablab” · Airò #1';

    const newest = newestReportedAt(s.readings);
    const mins = newest ? Math.max(0, Math.round((s.checkedAt.getTime() - newest.getTime()) / 60000)) : null;
    const lvl = s.status.level;
    word.textContent = s.status.title.replace(/ air$/, '');
    const index = lvl === 'unknown' ? '—' : String(Math.round(s.status.ratio * 100));
    note.textContent = `Index ${index}/100 · ${mins === null ? '—' : mins + ' min ago'}`;
    chip.className = 'device-chip' + (lvl === 'good' ? '' : lvl === 'unknown' ? ' none' : ' warn');
    chip.textContent = lvl === 'good' ? 'SAFE TO PRINT' : lvl === 'unknown' ? 'NO DATA' : 'AIR THE ROOM';

    for (const t of tiles) {
      const d = READINGS[t.key];
      val(t.value, formatValue(d, s.readings[t.key].value), d.unit);
    }
    const tv = READINGS.temperature;
    const hv = READINGS.humidity;
    th.value.replaceChildren(
      el('span', 'home-num', `${formatValue(tv, s.readings.temperature.value)}°`),
      el('span', 'home-num', '·'),
      el('span', 'home-num', formatValue(hv, s.readings.humidity.value)),
      el('span', 'home-unit', hv.unit),
    );
  };

  return watchLive(render);
};
