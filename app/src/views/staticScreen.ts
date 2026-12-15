import type { View } from '../router';
import { tabbar, type Tab } from '../ui/tabbar';

export interface Hotspot { x: number; y: number; w: number; h: number; href: string }

export function staticScreen(img: string, hotspots: Hotspot[], tab: Tab | null): View {
  return (root) => {
    const outer = document.createElement('div');
    outer.className = 'static-screen';
    const wrap = document.createElement('div');
    wrap.className = 'static-box';
    outer.append(wrap);
    const image = document.createElement('img');
    image.src = img;
    image.alt = '';
    wrap.append(image);
    for (const h of hotspots) {
      const a = document.createElement('a');
      a.className = 'hotspot';
      a.href = h.href;
      a.style.left = `${h.x * 100}%`;
      a.style.top = `${h.y * 100}%`;
      a.style.width = `${h.w * 100}%`;
      a.style.height = `${h.h * 100}%`;
      wrap.append(a);
    }
    root.append(outer, tabbar(tab));
  };
}
