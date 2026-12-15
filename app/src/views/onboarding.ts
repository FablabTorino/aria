import type { View } from '../router';
import { ICON, el } from '../ui/dom';
import { button, topbar } from '../ui/kit';

/** Set once the mock onboarding is done; "Log out" clears it. */
export const WELCOMED_KEY = 'airo.welcomed';

export const welcomed = () => localStorage.getItem(WELCOMED_KEY) === '1';

export const welcome: View = (root) => {
  const p = el('div', 'center-screen welcome');
  const login = button('LOGIN / REGISTER', 'lime', undefined, '#/connect');
  login.insertAdjacentHTML('beforeend', ICON.arrow);
  p.append(el('h1', 'logo', 'airò'), login);
  root.append(p);
};

export const connect: View = (root) => {
  const p = el('div', 'center-screen connect');
  const btn = el('button', 'wifi-btn');
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Connect');
  btn.innerHTML = ICON.wifi;
  const hint = el('p', 'center-hint', 'Tap to look for your Airò on Wi-Fi');
  let timer: ReturnType<typeof setTimeout> | undefined;
  btn.addEventListener('click', () => {
    if (timer) return;
    btn.classList.add('busy');
    hint.textContent = 'Connecting to Airò #1…';
    timer = setTimeout(() => {
      localStorage.setItem(WELCOMED_KEY, '1');
      location.hash = '#/';
    }, 1400);
  });
  p.append(topbar(null), el('h1', 'center-title', 'Connect your Airò'), btn, hint);
  root.append(p);
  return () => clearTimeout(timer);
};

export const noAiro: View = (root) => {
  const p = el('div', 'center-screen no-airo');
  const actions = el('div', 'center-actions');
  actions.append(button('FIND ONE', 'lime', undefined, '#/map'), button('HAVE YOUR SAY', 'outline', undefined, '#/survey'));
  p.append(topbar(null), el('h1', 'center-title', 'You’re in a place without Airò.'), actions);
  root.append(p);
};
