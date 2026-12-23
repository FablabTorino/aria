import type { View } from '../router';
import { AuthError, fetchHistory } from '../ha';
import { formatValue } from '../quality';
import { CARD_KEYS, READINGS, type ReadingKey } from '../sensors';
import { hourlyBars, summary, trendSeries, type Point } from '../stats';
import { moduleById, type ModuleId } from '../modules';
import { barChart, trendChart } from '../ui/charts';
import { readingBar } from '../ui/readingBar';
import { ICON, el } from '../ui/dom';
import { backLink, profileLink, topbar } from '../ui/kit';
import { showTokenPrompt } from './tokenPrompt';
import { AUTH_MSG, watchLive } from './watch';

const HISTORY_MS = 5 * 60_000;
const BARS = 5;
// History covers 24 h: windows of 5 bars going back up to 20 h.
const MAX_OFFSET = 15;
const MODULE_OF: Record<ReadingKey, ModuleId> = { pm2_5: 'pms5003', co2: 'scd41', humidity: 'scd41', temperature: 'scd41', tvoc: 'sgp30' };

export const reading: View = (root, params) => {
  const key = params.key as ReadingKey;
  if (!(CARD_KEYS as string[]).includes(key)) {
    location.replace('#/');
    return;
  }
  const def = READINGS[key];

  const page = el('div', 'reading');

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
  let offset = 0;
  const arrowBtn = (icon: string, label: string, step: number) => {
    const b = el('button', 'reading-nav');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    b.addEventListener('click', () => {
      offset = Math.min(MAX_OFFSET, Math.max(0, offset + step));
      renderHistory(lastNow);
    });
    return b;
  };
  const older = arrowBtn(ICON.back, 'Earlier hours', BARS);
  const newer = arrowBtn(ICON.arrow, 'Later hours', -BARS);
  const statsHead = el('div', 'reading-stats-head');
  statsHead.append(older, el('h2', 'reading-title', 'STATISTICS'), newer);
  stats.append(statsHead);
  const chartBox = el('div', 'reading-chart');
  const rows = el('div', 'reading-rows');
  stats.append(chartBox, rows);

  // Trend card.
  const trend = el('div', 'reading-card');
  trend.append(el('h2', 'reading-title left', 'OVERALL TREND'));
  const trendBox = el('div', 'reading-chart trend');
  const note = el('p', 'reading-note');
  const trendRows = el('div', 'reading-rows');
  trend.append(trendBox, note, trendRows);

  const mod = moduleById(MODULE_OF[key])!;
  const recal = el('a', 'card recal');
  recal.href = `#/sensor/${mod.id}`;
  const recalIcon = el('span', 'recal-icon');
  recalIcon.innerHTML = ICON.recal;
  recal.append(recalIcon, el('span', 'recal-label', 'RECALIBRATION'), el('span', 'recal-val', mod.usage.recalibration));

  page.append(topbar(backLink('#/'), profileLink()), top, stats, trend, recal);
  root.append(page);

  let live: number | null = null;
  let gotLive = false;
  let offline = false;
  let points: Point[] = [];
  let histOk = true;
  let lastNow = new Date();

  const unit = (v: string) => (v === '—' ? v : `${v} ${def.unit}`);

  const renderTop = () => {
    topValue.replaceChildren(el('span', 'home-num', formatValue(def, live)), el('span', 'home-unit', def.unit));
    topBar.replaceChildren(readingBar(def, live));
  };

  const renderHistory = (now: Date) => {
    lastNow = now;
    const s = summary(points, now, def);
    const today = gotLive ? live : s.current;
    const bars = hourlyBars(points, now, BARS, offset);
    chartBox.replaceChildren(barChart(bars, def.color, def.threshold));
    older.disabled = offset >= MAX_OFFSET;
    newer.disabled = offset === 0;
    const row = (label: string, v: number | null) => {
      const r = el('div', 'reading-row');
      r.append(el('span', undefined, label), el('span', 'reading-row-val', unit(formatValue(def, v))));
      return r;
    };
    // Statistics: the hours on screen. Trend: the whole 24 h.
    const vals = bars.map((b) => b.value).filter((v): v is number => v !== null);
    const tg = def.target;
    const winBest = !vals.length
      ? null
      : def.better === 'target' && tg !== undefined
        ? vals.reduce((a, b) => (Math.abs(b - tg) < Math.abs(a - tg) ? b : a))
        : Math.min(...vals);
    const winAvg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    rows.replaceChildren(row('Today', today), row('Best', winBest), row('Average', winAvg));
    trendRows.replaceChildren(row('Today', today), row('Best', s.best), row('Average', s.average));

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
  const stop = watchLive((s) => {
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
