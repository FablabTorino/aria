import type { View } from '../router';
import { clearToken } from '../ha';
import { ICON, el } from '../ui/dom';
import { backLink, list, page, row, secLabel, toast, topbar } from '../ui/kit';
import { WELCOMED_KEY } from './onboarding';
import { watchLive } from './watch';

function deviceRow(href: string | null, name: string): { a: HTMLAnchorElement; dot: HTMLElement; status: HTMLElement } {
  const a = el('a', 'card device-row');
  a.href = href ?? '#';
  if (!href) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      toast();
    });
  }
  const img = el('span', 'device-thumb');
  const text = el('span', 'device-row-text');
  const line = el('span', 'device-row-status');
  const dot = el('span', 'device-online off');
  const status = el('span');
  line.append(dot, status);
  text.append(el('span', 'device-row-name', name), line);
  const arrow = el('span', 'row-arrow');
  arrow.innerHTML = ICON.arrow;
  a.append(img, text, arrow);
  return { a, dot, status };
}

export const profile: View = (root) => {
  const p = page('profile');

  const who = el('header', 'profile-head');
  const avatar = el('div', 'avatar', 'LS');
  const edit = el('span', 'avatar-edit');
  edit.innerHTML = ICON.pencil;
  avatar.append(edit);
  const names = el('div');
  names.append(el('h1', 'page-title', 'Laure Smith'), el('p', 'page-sub', 'Private owner'));
  who.append(avatar, names);

  const stats = el('div', 'card profile-stats');
  for (const [n, l] of [['2', 'DEVICES'], ['146', 'DAYS MONITORED'], ['38', 'PLACES SHARED']]) {
    const s = el('div');
    s.append(el('span', 'profile-stat', n), el('span', 'profile-stat-label', l));
    stats.append(s);
  }

  const d1 = deviceRow('#/device', 'AIRÒ Fablab 1');
  d1.status.textContent = '…';
  const d2 = deviceRow(null, 'AIRÒ Fablab 2');
  d2.status.textContent = 'Offline · At Fablab · last seen 2 h ago';
  const add = el('a', 'add-device');
  add.href = '#/connect';
  add.innerHTML = ICON.plus;
  add.append(' ADD A DEVICE');

  const logout = el('a', 'link-under', 'LOG OUT');
  logout.href = '#/welcome';
  logout.addEventListener('click', () => localStorage.removeItem(WELCOMED_KEY));

  p.append(
    topbar(backLink('#/'), null),
    who,
    stats,
    secLabel('MY DEVICES'),
    d1.a,
    d2.a,
    add,
    secLabel('GENERAL'),
    list(
      row('NOTIFICATIONS', { value: 'On', href: '#/notifications' }),
      row('MAP SHARING', { value: 'Public' }),
      row('PRIVACY & DATA'),
      row('UNITS', { value: 'µg/m³ · °C' }),
    ),
    secLabel('SUPPORT'),
    list(row('HELP & FORUM'), row('CONFIGURATOR', { value: 'Website' }), row('ABOUT AIRÒ', { value: 'v1.2' })),
    logout,
  );
  if (!import.meta.env.DEV) {
    const forget = el('a', 'forget-token', 'Forget Home Assistant token');
    forget.href = '#';
    forget.addEventListener('click', (e) => {
      e.preventDefault();
      clearToken();
      location.reload();
    });
    p.append(forget);
  }
  root.append(p);

  return watchLive((s) => {
    const offline = s.error !== null || s.status.level === 'unknown';
    d1.dot.classList.toggle('off', offline);
    d1.status.textContent = offline ? 'Offline · At Fablab' : `Online · At Fablab · ${s.status.title.toLowerCase()}`;
  });
};
