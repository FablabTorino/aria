const NS = 'http://www.w3.org/2000/svg';

function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

const W = 310;

/** Bars with hour labels. Last bar uses `color`, others are black. Null = no bar, label kept. */
export function barChart(
  bars: { hour: number; value: number | null }[],
  color: string,
  threshold: number | null,
): SVGSVGElement {
  const H = 170;
  const top = 10;
  const base = 136; // baseline y
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart chart-bars', role: 'img', 'aria-label': 'Last hours' });
  const vals = bars.map((b) => b.value).filter((v): v is number => v !== null);
  const max = Math.max(0, ...vals);
  const hasData = vals.length > 0 && max > 0;
  const axisMax = hasData ? max * 1.1 : 1;
  const y = (v: number) => base - (v / axisMax) * (base - top);

  svg.append(s('line', { x1: 0, x2: W, y1: base, y2: base, class: 'chart-axis' }));
  if (threshold !== null && hasData && threshold > 0 && threshold <= axisMax) {
    svg.append(s('line', { x1: 0, x2: W, y1: y(threshold), y2: y(threshold), class: 'chart-threshold' }));
  }
  const n = bars.length;
  bars.forEach((b, i) => {
    const x = ((i + 0.5) * W) / n;
    if (b.value !== null && hasData) {
      const y1 = Math.min(base - 6, y(b.value));
      svg.append(
        s('line', {
          x1: x, x2: x, y1, y2: base - 3,
          stroke: i === n - 1 ? color : '#000',
          'stroke-width': 6,
          'stroke-linecap': 'round',
        }),
      );
    }
    const label = s('text', { x, y: base + 28, class: 'chart-label', 'text-anchor': 'middle' });
    label.textContent = String(b.hour);
    svg.append(label);
  });
  return svg;
}

/** 24 h polyline with a pill at the latest value. */
export function trendChart(series: { t: Date; v: number }[], color: string, now: Date): SVGSVGElement {
  const H = 150;
  const padX = 8;
  const top = 44;
  const bottom = 134;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart chart-trend', role: 'img', 'aria-label': 'Last 24 hours' });
  const cols = 6;
  for (let i = 1; i < cols; i++) {
    const x = (i * W) / cols;
    svg.append(s('line', { x1: x, x2: x, y1: 20, y2: bottom, class: 'chart-grid' }));
  }
  if (series.length === 0) return svg;

  const t1 = now.getTime();
  const t0 = Math.max(t1 - 24 * 3600_000, series[0].t.getTime());
  const vs = series.map((p) => p.v);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const span = hi - lo || 1;
  const x = (t: Date) => padX + ((t.getTime() - t0) / (t1 - t0 || 1)) * (W - 2 * padX - 40);
  const y = (v: number) => (hi === lo ? (top + bottom) / 2 : bottom - ((v - lo) / span) * (bottom - top));

  const pts = series.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`);
  if (pts.length === 1) pts.push(pts[0]);
  svg.append(s('polyline', { points: pts.join(' '), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));

  const last = series[series.length - 1];
  const lx = x(last.t);
  const ly = y(last.v);
  svg.append(s('line', { x1: lx, x2: lx, y1: 20, y2: ly, class: 'chart-cursor', stroke: color }));
  svg.append(s('circle', { cx: lx, cy: ly, r: 4, fill: color }));
  return svg;
}
