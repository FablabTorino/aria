// Building blocks for the screens. Mock controls keep their state only while the screen is open.
import { hasInAppHistory } from '../router';
import { ICON, el } from './dom';

export function iconLink(href: string, icon: string, label: string): HTMLAnchorElement {
  const a = el('a', 'home-icon');
  a.href = href;
  a.setAttribute('aria-label', label);
  a.innerHTML = icon;
  return a;
}

/** Back goes to the previous screen when there is one, else to `fallback`. */
export function backLink(fallback: string): HTMLAnchorElement {
  const a = iconLink(fallback, ICON.back, 'Back');
  a.addEventListener('click', (e) => {
    if (!hasInAppHistory()) return;
    e.preventDefault();
    history.back();
  });
  return a;
}

export const profileLink = () => iconLink('#/profile', ICON.profile, 'Profile');

export function topbar(left: HTMLElement | null, right: HTMLElement | null = profileLink(), middle?: HTMLElement): HTMLElement {
  const bar = el('div', 'topbar');
  bar.append(left ?? el('span'), middle ?? el('span'), right ?? el('span'));
  return bar;
}

export function pageTitle(title: string, sub?: string): HTMLElement {
  const h = el('header', 'page-head');
  h.append(el('h1', 'page-title', title));
  if (sub) h.append(el('p', 'page-sub', sub));
  return h;
}

export function secLabel(left: string, right?: string | HTMLElement): HTMLElement {
  const r = el('div', 'sec-label');
  r.append(el('span', undefined, left));
  if (typeof right === 'string') r.append(el('span', undefined, right));
  else if (right) r.append(right);
  return r;
}

export const card = (cls = '') => el('div', ('card ' + cls).trim());

let toastTimer: ReturnType<typeof setTimeout> | undefined;
/** Dead ends of the mock say so instead of doing nothing. */
export function toast(text = 'Not in this prototype'): void {
  document.querySelector('.toast')?.remove();
  const t = el('div', 'toast', text);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 1800);
}

export interface RowOpts {
  value?: string;
  sub?: string;
  href?: string;
  onClick?: () => void;
  arrow?: boolean;
  right?: HTMLElement;
}

/** One line of a list card: LABEL ··· value →. Without href/onClick it is a toast. */
export function row(label: string, o: RowOpts = {}): HTMLElement {
  const interactive = o.href !== undefined || o.onClick !== undefined || o.arrow !== false;
  const r = interactive ? el('a', 'row') : el('div', 'row');
  if (r instanceof HTMLAnchorElement) {
    r.href = o.href ?? '#';
    if (o.href === undefined) {
      r.addEventListener('click', (e) => {
        e.preventDefault();
        (o.onClick ?? toast)();
      });
    }
  }
  const text = el('div', 'row-text');
  text.append(el('span', 'row-label', label));
  if (o.sub) text.append(el('span', 'row-sub', o.sub));
  r.append(text);
  if (o.value !== undefined) r.append(el('span', 'row-value', o.value));
  if (o.right) r.append(o.right);
  if (interactive && o.arrow !== false && !o.right) {
    const a = el('span', 'row-arrow');
    a.innerHTML = ICON.arrow;
    r.append(a);
  }
  return r;
}

export function list(...rows: HTMLElement[]): HTMLElement {
  const c = card('list');
  c.append(...rows);
  return c;
}

/** key ··· value rows without arrows (spec sheets). */
export function specList(pairs: [string, string | HTMLElement][]): HTMLElement {
  const c = card('specs');
  for (const [k, v] of pairs) {
    const r = el('div', 'spec');
    r.append(el('span', undefined, k));
    if (typeof v === 'string') r.append(el('span', 'spec-val', v));
    else r.append(v);
    c.append(r);
  }
  return c;
}

export function toggle(on: boolean, label: string, onChange?: (on: boolean) => void): HTMLButtonElement {
  const b = el('button', 'toggle');
  b.type = 'button';
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-label', label);
  const set = (v: boolean) => {
    on = v;
    b.setAttribute('aria-checked', String(v));
  };
  set(on);
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    set(!on);
    onChange?.(on);
  });
  return b;
}

export function toggleRow(label: string, sub: string | undefined, on: boolean, onChange?: (on: boolean) => void): HTMLElement {
  return row(label, { sub, right: toggle(on, label, onChange), arrow: false });
}

/** Segmented control: one option active. */
export function segmented(options: string[], active: number, onChange?: (i: number) => void): HTMLElement {
  const box = el('div', 'seg');
  const btns = options.map((o, i) => {
    const b = el('button', i === active ? 'active' : undefined, o);
    b.type = 'button';
    b.addEventListener('click', () => {
      btns.forEach((x, j) => x.classList.toggle('active', j === i));
      onChange?.(i);
    });
    return b;
  });
  box.append(...btns);
  return box;
}

/** Wrapping pill chips. `multi`: any number active, else at most one. */
export function chips(options: string[], active: number[], multi: boolean, onChange?: (active: number[]) => void): HTMLElement {
  const box = el('div', 'chips');
  let sel = new Set(active);
  const btns = options.map((o, i) => {
    const b = el('button', 'chip', o);
    b.type = 'button';
    b.addEventListener('click', () => {
      if (multi) {
        if (sel.has(i)) sel.delete(i);
        else sel.add(i);
      } else {
        sel = sel.has(i) ? new Set() : new Set([i]);
      }
      paint();
      onChange?.([...sel]);
    });
    return b;
  });
  const paint = () => btns.forEach((b, i) => b.classList.toggle('active', sel.has(i)));
  paint();
  box.append(...btns);
  return box;
}

/** 1–5 scale with end captions. */
export function scale(active: number | null, lo: string, hi: string, onChange?: (v: number) => void): HTMLElement {
  const wrap = el('div', 'scale');
  const btns = el('div', 'scale-btns');
  const all = [1, 2, 3, 4, 5].map((n) => {
    const b = el('button', 'chip', String(n));
    b.type = 'button';
    b.addEventListener('click', () => {
      all.forEach((x, j) => x.classList.toggle('active', j === n - 1));
      onChange?.(n);
    });
    if (n === active) b.classList.add('active');
    return b;
  });
  btns.append(...all);
  const caps = el('div', 'scale-caps');
  caps.append(el('span', undefined, lo), el('span', undefined, hi));
  wrap.append(btns, caps);
  return wrap;
}

export function button(text: string, cls: 'lime' | 'outline' | 'lavender', onClick?: () => void, href?: string): HTMLElement {
  const b = href ? el('a', `btn ${cls}`, text) : el('button', `btn ${cls}`, text);
  if (b instanceof HTMLAnchorElement) b.href = href!;
  else (b as HTMLButtonElement).type = 'button';
  b.addEventListener('click', (e) => {
    if (href) return;
    e.preventDefault();
    (onClick ?? toast)();
  });
  return b;
}

/** A `.page` column: topbar, content, room for the tab bar. */
export function page(cls = ''): HTMLElement {
  return el('div', ('page ' + cls).trim());
}
