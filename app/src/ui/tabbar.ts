import { el } from './dom';

export type Tab = 'home' | 'map' | 'discover';

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'map', label: 'Map', href: '#/map' },
  { id: 'discover', label: 'Discover', href: '#/discover' },
];

/** Bottom bar. `null`: shown with no tab active (profile, settings). */
export function tabbar(active: Tab | null): HTMLElement {
  const nav = el('nav', 'tabbar');
  for (const t of TABS) {
    const a = el('a', t.id === active ? 'active' : undefined, t.label);
    a.href = t.href;
    nav.append(a);
  }
  return nav;
}
