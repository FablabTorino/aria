import type { View } from '../router';
import type { LiveSnapshot } from '../live';
import { formatValue } from '../quality';
import { CARD_KEYS, READINGS } from '../sensors';
import { createDotField } from '../ui/dotField';
import { bar, readingBar } from '../ui/readingBar';
import { ICON, el, newestReportedAt } from '../ui/dom';
import { watchLive } from './watch';

// "Optimal": what the field looks like in clean air.
const OPTIMAL = { status: { level: 'good', ratio: 0 }, readings: {} } as unknown as LiveSnapshot;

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
    const newest = newestReportedAt(s.readings);
    if (newest) {
      const secs = Math.max(0, Math.round((s.checkedAt.getTime() - newest.getTime()) / 1000));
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
  let optimal = false;
  let last: LiveSnapshot | null = null;
  const chipBtns = ['Now', 'Optimal'].map((label, i) => {
    const b = el('button', 'home-chip' + (i === 0 ? ' active' : ''), label);
    b.type = 'button';
    b.addEventListener('click', () => {
      optimal = i === 1;
      chipBtns.forEach((x, j) => x.classList.toggle('active', j === i));
      if (optimal) dots.update(OPTIMAL);
      else if (last) dots.update(last);
    });
    return b;
  });
  chips.append(...chipBtns);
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
  root.append(page);

  const onScroll = () => {
    topbar.classList.toggle('scrolled', window.scrollY > 40);
    // Past the field, give the bar a backdrop so cards slide under it.
    topbar.classList.toggle('solid', window.scrollY > field.offsetHeight - 110);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const dots = createDotField(canvas);
  const stop = watchLive((s) => {
    last = s;
    if (!optimal) dots.update(s);
    renderDetails(details, s);
  });

  return () => {
    stop();
    dots.destroy();
    window.removeEventListener('scroll', onScroll);
  };
};
