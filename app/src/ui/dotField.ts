import type { LiveSnapshot } from '../live';
import { READINGS, type ReadingKey } from '../sensors';

const GREY = '#e0e0e0';
const LAVENDER = '#a9abfe';
// Thresholded readings, each with its share of the field.
const COLOURED: ReadingKey[] = ['pm2_5', 'tvoc', 'co2'];

/**
 * Target colour of every dot for a snapshot.
 * Count = round(60 + 240 * ratio). Each thresholded reading gets
 * min(1, value/threshold) / 3 of the count in its colour; the rest is lavender.
 * Unknown level: 60 grey dots.
 */
export function dotColours(s: Pick<LiveSnapshot, 'readings' | 'status'>): string[] {
  if (s.status.level === 'unknown') return Array(60).fill(GREY);
  const n = Math.round(60 + 240 * s.status.ratio);
  const out: string[] = [];
  for (const key of COLOURED) {
    const def = READINGS[key];
    const v = s.readings[key]?.value;
    const r = v == null || def.threshold === null ? 0 : Math.min(1, Math.max(0, v / def.threshold));
    const c = Math.round((n * r) / 3);
    for (let i = 0; i < c; i++) out.push(def.color);
  }
  while (out.length < n) out.push(LAVENDER);
  return out;
}

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  col: RGB;
  target: string;
  alpha: number;
  dying: boolean;
}

export function createDotField(canvas: HTMLCanvasElement): { update(s: LiveSnapshot): void; destroy(): void } {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let dots: Dot[] = [];
  let raf = 0;
  let last = 0;
  let destroyed = false;

  const resize = () => {
    const nw = canvas.clientWidth;
    const nh = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(nw * dpr);
    canvas.height = Math.round(nh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (w && h) for (const d of dots) { d.x *= nw / w; d.y *= nh / h; }
    w = nw;
    h = nh;
  };

  const spawn = (target: string): Dot => {
    const a = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 6; // px/s: slow drift
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: 6 + Math.random() ** 4 * 4, // 6–10 px, mostly near 6 as in the design
      col: rgb(target),
      target,
      alpha: 0,
      dying: false,
    };
  };

  const update = (s: LiveSnapshot) => {
    const want = dotColours(s);
    let alive = dots.filter((d) => !d.dying);
    // Shrink: fade out random extras.
    alive.sort(() => Math.random() - 0.5);
    while (alive.length > want.length) alive.pop()!.dying = true;
    // Keep dots whose colour is still needed, recolour the rest.
    const need = new Map<string, number>();
    for (const c of want) need.set(c, (need.get(c) ?? 0) + 1);
    const free: Dot[] = [];
    for (const d of alive) {
      const k = need.get(d.target) ?? 0;
      if (k > 0) need.set(d.target, k - 1);
      else free.push(d);
    }
    const rest: string[] = [];
    for (const [c, k] of need) for (let i = 0; i < k; i++) rest.push(c);
    for (const d of free) d.target = rest.pop()!;
    // Grow: fade in new dots.
    for (const c of rest) dots.push(spawn(c));
  };

  const frame = (t: number) => {
    if (destroyed || document.hidden) { raf = 0; return; }
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    const ease = 1 - Math.exp(-dt * 1.5);
    ctx.clearRect(0, 0, w, h);
    dots = dots.filter((d) => !(d.dying && d.alpha < 0.01));
    for (const d of dots) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < -d.r) d.x += w + 2 * d.r;
      else if (d.x > w + d.r) d.x -= w + 2 * d.r;
      if (d.y < -d.r) d.y += h + 2 * d.r;
      else if (d.y > h + d.r) d.y -= h + 2 * d.r;
      const tc = rgb(d.target);
      for (let i = 0; i < 3; i++) d.col[i] += (tc[i] - d.col[i]) * ease;
      d.alpha += ((d.dying ? 0 : 1) - d.alpha) * ease;
      ctx.globalAlpha = d.alpha;
      ctx.fillStyle = `rgb(${d.col[0] | 0},${d.col[1] | 0},${d.col[2] | 0})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (destroyed || document.hidden || raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else start();
  };

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    update,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
