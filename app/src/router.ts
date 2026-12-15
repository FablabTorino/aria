export type View = (root: HTMLElement, params: Record<string, string>) => (() => void) | void;

let cleanup: (() => void) | void;

export function stopCurrentView(): void {
  if (cleanup) cleanup();
  cleanup = undefined;
}

function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) {
      try {
        params[p[i].slice(1)] = decodeURIComponent(s[i]);
      } catch {
        return null; // malformed escape such as %
      }
    }
    else if (p[i] !== s[i]) return null;
  }
  return params;
}

export function startRouter(root: HTMLElement, routes: Record<string, View>): void {
  const render = () => {
    const path = location.hash.replace(/^#/, '') || '/';
    for (const pattern of Object.keys(routes)) {
      const params = match(pattern, path);
      if (!params) continue;
      stopCurrentView();
      root.replaceChildren();
      window.scrollTo(0, 0);
      cleanup = routes[pattern](root, params);
      return;
    }
    location.replace('#/');
  };
  window.addEventListener('hashchange', render);
  render();
}
