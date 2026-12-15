export type Tab = 'home' | 'map' | 'discover';

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'map', label: 'Map', href: '#/map' },
  { id: 'discover', label: 'Discover', href: '#/discover' },
];

export function tabbar(active: Tab | null): HTMLElement {
  const nav = document.createElement('nav');
  nav.className = 'tabbar';
  for (const t of TABS) {
    const a = document.createElement('a');
    a.href = t.href;
    a.textContent = t.label;
    if (t.id === active) a.className = 'active';
    nav.append(a);
  }
  return nav;
}
