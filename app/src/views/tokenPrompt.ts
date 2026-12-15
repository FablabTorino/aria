import { setToken } from '../ha';
import { stopCurrentView } from '../router';

export function showTokenPrompt(message?: string): void {
  stopCurrentView();
  const root = document.querySelector<HTMLElement>('#app')!;
  const form = document.createElement('form');
  form.className = 'token-prompt';
  const h = document.createElement('h1');
  h.textContent = 'airò';
  const p = document.createElement('p');
  p.textContent = message ?? 'Paste a Home Assistant long-lived access token.';
  const input = document.createElement('input');
  input.type = 'password';
  input.placeholder = 'Token';
  input.autocomplete = 'off';
  input.required = true;
  const btn = document.createElement('button');
  btn.type = 'submit';
  btn.textContent = 'Save';
  form.append(h, p, input, btn);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) return;
    setToken(t);
    location.hash = '#/';
    location.reload();
  });
  root.replaceChildren(form);
  input.focus();
}
