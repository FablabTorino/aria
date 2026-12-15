import type { View } from '../router';
import { startLive, type LiveSnapshot } from '../live';
import { formatValue } from '../quality';
import { CARD_KEYS, READINGS } from '../sensors';
import { createDotField } from '../ui/dotField';
import { bar, readingBar } from '../ui/readingBar';
import { tabbar } from '../ui/tabbar';
import { showTokenPrompt } from './tokenPrompt';

const svg = (body: string, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  profile: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
  up: svg('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 16),
  chevron: svg('<path d="m7 14 5-5 5 5"/>', 16),
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

function card(href: string, head: HTMLElement[], body: HTMLElement[]): HTMLAnchorElement {
  const a = el('a', 'home-card');
  a.href = href;
  const top = el('div', 'home-card-head');
  const arrow = el('span', 'home-card-arrow');
  arrow.innerHTML = ICON.arrow;
  top.append(...head, arrow);
  a.append(top, ...body);
  return a;
}

function renderDetails(box: HTMLElement, s: LiveSnapshot) {
  const title = el('h2', 'home-title', s.status.title);
  const pill = el('p', 'home-advice');
  pill.innerHTML = ICON.info;
  pill.append(el('span', undefined, s.status.advice));

  // Assumption: "Overall quality" opens the device screen (its "Air now" card).
  const overall = card('#/device', [el('span', 'home-card-label', 'OVERALL QUALITY')], [bar(s.status.ratio, '#000')]);
  overall.classList.add('home-overall');

  const cards = CARD_KEYS.map((key) => {
    const def = READINGS[key];
    const r = s.readings[key];
    const dot = el('span', 'home-dot');
    dot.style.background = def.color;
    const value = el('div', 'home-value');
    value.append(el('span', 'home-num', formatValue(def, r.value)), el('span', 'home-unit', def.unit));
    return card(`#/reading/${key}`, [dot, el('span', 'home-card-label', def.label)], [value, readingBar(def, r.value)]);
  });

  let note = 'Sensor offline';
  if (s.error !== 'network' && s.status.level !== 'unknown') {
    const times = CARD_KEYS.map((k) => s.readings[k].reportedAt?.getTime()).filter((t): t is number => t != null);
    if (times.length) {
      const secs = Math.max(0, Math.round((s.checkedAt.getTime() - Math.max(...times)) / 1000));
      note = `updated ${secs} s ago`;
    }
  }
  box.replaceChildren(title, pill, overall, ...cards, el('p', 'home-updated', note));
}

export const home: View = (root) => {
  const page = el('div', 'home');

  // Fixed top bar: back-to-top (only once scrolled) and profile.
  const topbar = el('div', 'home-topbar');
  const upBtn = el('button', 'home-icon home-up');
  upBtn.type = 'button';
  upBtn.setAttribute('aria-label', 'Back to top');
  upBtn.innerHTML = ICON.up;
  upBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  const profile = el('a', 'home-icon home-profile');
  profile.href = '#/profile';
  profile.setAttribute('aria-label', 'Profile');
  profile.innerHTML = ICON.profile;
  topbar.append(upBtn, profile);

  // First screen: the dot field.
  const field = el('section', 'home-field');
  const canvas = el('canvas', 'home-canvas');
  const header = el('header', 'home-header');
  header.append(el('h1', 'home-place', 'FabLab, 3D room'), el('p', 'home-station', 'Station 1'));
  const chips = el('div', 'home-chips');
  chips.append(el('span', 'home-chip active', 'Now'), el('span', 'home-chip', 'Optimal'));
  header.append(chips);
  const details = el('section', 'home-details');
  const hint = el('button', 'home-scroll');
  hint.type = 'button';
  hint.append(el('span', undefined, 'SCROLL UP'));
  hint.insertAdjacentHTML('beforeend', ICON.chevron);
  // Like 4159: the title sits under the last band of dots.
  hint.addEventListener('click', () => window.scrollTo({ top: field.offsetHeight - 180, behavior: 'smooth' }));
  field.append(canvas, header, hint);

  page.append(topbar, field, details);
  root.append(page, tabbar('home'));

  const onScroll = () => {
    topbar.classList.toggle('scrolled', window.scrollY > 40);
    // Past the field, give the bar a backdrop so cards slide under it.
    topbar.classList.toggle('solid', window.scrollY > field.offsetHeight - 110);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const dots = createDotField(canvas);
  const stop = startLive((s) => {
    if (s.error === 'auth') {
      showTokenPrompt('Token rejected by Home Assistant. Paste a new one.');
      return;
    }
    dots.update(s);
    renderDetails(details, s);
  });

  return () => {
    stop();
    dots.destroy();
    window.removeEventListener('scroll', onScroll);
  };
};
