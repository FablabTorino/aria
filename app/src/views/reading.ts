import type { View } from '../router';
import { AuthError, fetchHistory } from '../ha';
import { startLive } from '../live';
import { formatValue } from '../quality';
import { CARD_KEYS, READINGS, type ReadingKey } from '../sensors';
import { hourlyBars, summary, trendSeries, type Point } from '../stats';
import { barChart, trendChart } from '../ui/charts';
import { readingBar } from '../ui/readingBar';
import { ICON, el } from '../ui/dom';
import { tabbar } from '../ui/tabbar';
import { showTokenPrompt } from './tokenPrompt';

const HISTORY_MS = 5 * 60_000;
const AUTH_MSG = 'Token rejected by Home Assistant. Paste a new one.';

export const reading: View = (root, params) => {
  const key = params.key as ReadingKey;
  if (!(CARD_KEYS as string[]).includes(key)) {
    location.replace('#/');
    return;
  }
  const def = READINGS[key];

  const page = el('div', 'reading');
  const topbar = el('div', 'reading-topbar');
  const back = el('a', 'home-icon');
  back.href = '#/';
  back.setAttribute('aria-label', 'Back');
  back.innerHTML = ICON.back;
  const profile = el('a', 'home-icon');
  profile.href = '#/profile';
  profile.setAttribute('aria-label', 'Profile');
  profile.innerHTML = ICON.profile;
  topbar.append(back, profile);

  // Top card (live).
  const top = el('div', 'reading-card');
  const dot = el('span', 'home-dot');
  dot.style.background = def.color;
  const head = el('div', 'home-card-head');
  head.append(dot, el('span', 'home-card-label', def.label));
  const topValue = el('div', 'home-value');
  const topBar = el('div');
  top.append(head, topValue, topBar);

  // Statistics card.
  const stats = el('div', 'reading-card');
  stats.append(el('h2', 'reading-title', 'STATISTICS'));
  const chartBox = el('div', 'reading-chart');
  const rows = el('div', 'reading-rows');
  stats.append(chartBox, rows);

  // Trend card.
  const trend = el('div', 'reading-card');
  trend.append(el('h2', 'reading-title left', 'OVERALL TREND'));
  const trendBox = el('div', 'reading-chart trend');
  const note = el('p', 'reading-note');
  trend.append(trendBox, note);

  page.append(topbar, top, stats, trend);
  root.append(page, tabbar('home'));

  let live: number | null = null;
  let gotLive = false;
  let offline = false;
  let points: Point[] = [];
  let histOk = true;

  const unit = (v: string) => (v === '—' ? v : `${v} ${def.unit}`);

  const renderTop = () => {
    topValue.replaceChildren(el('span', 'home-num', formatValue(def, live)), el('span', 'home-unit', def.unit));
    topBar.replaceChildren(readingBar(def, live));
  };

  const renderHistory = (now: Date) => {
    const s = summary(points, now, def);
    const today = gotLive ? live : s.current;
    chartBox.replaceChildren(barChart(hourlyBars(points, now, 5), def.color, def.threshold));
    const row = (label: string, v: number | null) => {
      const r = el('div', 'reading-row');
      r.append(el('span', undefined, label), el('span', 'reading-row-val', unit(formatValue(def, v))));
      return r;
    };
    rows.replaceChildren(row('Today', today), row('Best', s.best), row('Average', s.average));

    const series = trendSeries(points, now);
    const chart = trendChart(series, def.color, now);
    trendBox.replaceChildren(chart);
    if (series.length) {
      const latest = series[series.length - 1].v;
      const pill = el('span', 'reading-pill', formatValue(def, latest));
      pill.style.background = def.color;
      pill.style.color = def.color === '#4157ff' ? '#fff' : '#000';
      const lx = chartLastX(chart);
      pill.style.left = `${lx}%`;
      trendBox.append(pill);
    }
    note.textContent = offline ? 'Sensor offline' : histOk ? '' : 'history unavailable';
  };

  const chartLastX = (chart: SVGSVGElement): number => {
    const c = chart.querySelector('circle');
    return c ? (Number(c.getAttribute('cx')) / 310) * 100 : 50;
  };

  let stopped = false;
  const loadHistory = async () => {
    const now = new Date();
    try {
      points = await fetchHistory(def.entityId, now);
      histOk = true;
    } catch (e) {
      if (stopped) return;
      if (e instanceof AuthError) {
        showTokenPrompt(AUTH_MSG);
        return;
      }
      histOk = false;
    }
    if (!stopped) renderHistory(now);
  };

  renderTop();
  renderHistory(new Date());
  void loadHistory();
  const timer = setInterval(() => void loadHistory(), HISTORY_MS);
  const stop = startLive((s) => {
    if (s.error === 'auth') {
      showTokenPrompt(AUTH_MSG);
      return;
    }
    gotLive = true;
    live = s.readings[key].value;
    offline = s.error !== null || s.readings[key].stale;
    renderTop();
    renderHistory(s.checkedAt);
  });

  return () => {
    stopped = true;
    clearInterval(timer);
    stop();
  };
};
