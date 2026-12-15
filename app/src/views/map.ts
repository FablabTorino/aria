import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { View } from '../router';
import { createDotField } from '../ui/dotField';
import { ICON, el } from '../ui/dom';
import { backLink, iconLink, profileLink, toast } from '../ui/kit';
import { watchLive } from './watch';

interface Place {
  name: string;
  address: string;
  at: [number, number];
  /** Only the Fablab has an Airò: its pin opens the live place. */
  href: string;
}

// Mock places, coordinates approximate.
const FABLAB: Place = { name: 'FABLAB', address: 'Via Egeo, Torino, TO', at: [45.0322, 7.6618], href: '#/place' };
const FAVOURITES: Place[] = [
  { name: 'PALESTRA ORANGE', address: 'Corso Rosselli, 21, Torino, TO', at: [45.0548, 7.6655], href: '#/no-airo' },
  { name: 'POLITECNICO DI TORINO - CITTADELLA POLITECNICA', address: 'Corso Luigi Settembrini, Torino, TO', at: [45.0278, 7.6293], href: '#/no-airo' },
  FABLAB,
];
const RECENT: Place[] = [
  { name: 'POLITECNICO DI TORINO - CITTADELLA POLITECNICA', address: 'Corso Luigi Settembrini, Torino, TO', at: [45.0278, 7.6293], href: '#/no-airo' },
  { name: 'TORINO PORTA SUSA', address: 'Corso Bolzano, Torino, TO', at: [45.0716, 7.665], href: '#/no-airo' },
  { name: 'BIBLIOTECA CIVICA', address: 'Via della Cittadella, 5, Torino, TO', at: [45.0723, 7.6743], href: '#/no-airo' },
];
const PINS = [FABLAB, FAVOURITES[0], RECENT[1], RECENT[2]];

function baseMap(box: HTMLElement, center: [number, number], zoom: number): L.Map {
  const map = L.map(box, { zoomControl: false, attributionControl: true }).setView(center, zoom);
  // OpenStreetMap tiles, greyed in CSS to match the design.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors',
  }).addTo(map);
  return map;
}

function starPin(p: Place, label: boolean): L.Marker {
  const icon = L.divIcon({
    className: 'star-pin',
    html: ICON.star + (label ? `<span>${p.name}</span>` : ''),
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
  return L.marker(p.at, { icon, title: p.name }).on('click', () => (location.hash = p.href));
}

export const mapView: View = (root) => {
  const screen = el('div', 'map-screen');
  const box = el('div', 'map-box');

  const search = el('a', 'map-search');
  search.href = '#/search';
  const icons = el('span', 'map-search-icons');
  icons.innerHTML = ICON.search;
  search.append(el('span', undefined, 'DOVE VUOI ANDARE?'), icons);
  const top = el('div', 'map-top');
  const bar = el('div', 'map-search-row');
  bar.append(search, profileLink());
  const cats = el('div', 'map-cats');
  for (const c of ['BAR', 'BIBLIOTECHE', 'PALESTRE', 'SHOPPING', 'UFFICI']) {
    const b = el('button', 'map-cat', c);
    b.type = 'button';
    b.addEventListener('click', () => b.classList.toggle('off'));
    cats.append(b);
  }
  top.append(bar, cats);

  const locate = el('button', 'home-icon map-locate');
  locate.type = 'button';
  locate.setAttribute('aria-label', 'My position');
  locate.innerHTML = ICON.locate;

  screen.append(box, top, locate);
  root.append(screen);

  const map = baseMap(box, [45.052, 7.66], 13);
  for (const p of PINS) starPin(p, false).addTo(map);
  locate.addEventListener('click', () => {
    map.locate({ setView: true, maxZoom: 15 });
  });
  map.on('locationerror', () => toast('Position not available'));
  return () => map.remove();
};

function placeRow(p: Place, icon: string): HTMLAnchorElement {
  const a = el('a', 'search-row');
  a.href = p.href;
  const i = el('span', 'search-row-icon');
  i.innerHTML = icon;
  const t = el('span', 'search-row-text');
  t.append(el('span', 'search-row-name', p.name), el('span', 'search-row-addr', p.address));
  a.append(i, t);
  return a;
}

export const search: View = (root) => {
  const screen = el('div', 'search-screen');
  const bar = el('div', 'search-bar');
  const input = el('input', 'search-input');
  input.type = 'search';
  input.placeholder = 'SEARCH HERE';
  const mic = el('span', 'search-mic');
  mic.innerHTML = ICON.mic;
  bar.append(backLink('#/map'), input, mic);
  const results = el('div', 'search-results');

  const render = () => {
    const q = input.value.trim().toUpperCase();
    const match = (p: Place) => !q || p.name.includes(q) || p.address.toUpperCase().includes(q);
    const fav = FAVOURITES.filter(match);
    const rec = RECENT.filter(match);
    results.replaceChildren();
    if (fav.length) results.append(el('p', 'search-label', 'PREFERITI'), ...fav.map((p) => placeRow(p, ICON.star)));
    if (rec.length) results.append(el('p', 'search-label', 'RECENTI'), ...rec.map((p) => placeRow(p, ICON.clock)));
    if (!fav.length && !rec.length) results.append(el('p', 'search-empty', 'No places found'));
  };
  input.addEventListener('input', render);
  render();

  screen.append(bar, results);
  root.append(screen);
  input.focus();
};

export const place: View = (root) => {
  const screen = el('div', 'map-screen place');
  const box = el('div', 'map-box');
  const pill = el('div', 'place-pill');
  pill.append(el('span', undefined, 'FABLAB TORINO - MAKERSPACE'), iconLink('#/map', ICON.close, 'Close'));

  const sheet = el('a', 'place-sheet');
  sheet.href = '#/';
  const handle = el('span', 'sheet-handle');
  const head = el('div', 'place-head');
  head.append(el('h1', 'home-place', 'FabLab, 3D room'), el('p', 'home-station', 'Station 1'));
  const chips = el('div', 'home-chips');
  chips.append(el('span', 'home-chip active', 'Now'), el('span', 'home-chip', 'Optimal'));
  head.append(chips);
  const canvas = el('canvas', 'place-canvas');
  const hint = el('span', 'home-scroll');
  hint.append(el('span', undefined, 'SCROLL UP'));
  hint.insertAdjacentHTML('beforeend', ICON.chevron);
  sheet.append(handle, head, canvas, hint);

  screen.append(box, pill, sheet);
  root.append(screen);

  const map = baseMap(box, [FABLAB.at[0] - 0.004, FABLAB.at[1]], 15);
  starPin(FABLAB, true).addTo(map);
  const dots = createDotField(canvas);
  const stop = watchLive((s) => dots.update(s));
  return () => {
    stop();
    dots.destroy();
    map.remove();
  };
};
