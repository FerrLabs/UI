import type { ConnectedPosition } from '@angular/cdk/overlay';

const INHERITED_TOKENS = [
  '--flr-bg',
  '--flr-rule',
  '--flr-accent',
  '--flr-accent-ink',
  '--flr-font-sans',
  '--font-sans',
  '--color-card',
  '--color-ink',
  '--color-ink-3',
  '--color-accent',
  '--color-rule',
  '--color-on-accent',
  '--color-rule-strong',
] as const;

export function inheritedTokens(element: HTMLElement): Record<string, string> {
  const style = getComputedStyle(element);
  const tokens: Record<string, string> = { color: style.color };
  for (const name of INHERITED_TOKENS) {
    const value = style.getPropertyValue(name).trim();
    if (value) tokens[name] = value;
  }
  return tokens;
}

const THEME_ATTRIBUTES = ['data-theme', 'data-accent', 'data-style'];

export function watchTheme(host: HTMLElement, onChange: () => void): () => void {
  const root = host.ownerDocument.documentElement;
  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, subtree: true, attributeFilter: THEME_ATTRIBUTES });
  const onTransitionEnd = (event: Event) => {
    if ((event.target as Node).contains(host)) onChange();
  };
  root.addEventListener('transitionend', onTransitionEnd);
  return () => {
    observer.disconnect();
    root.removeEventListener('transitionend', onTransitionEnd);
  };
}

export const PANEL_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -6 },
];
