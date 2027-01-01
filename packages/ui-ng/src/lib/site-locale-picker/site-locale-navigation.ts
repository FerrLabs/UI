import { InjectionToken } from '@angular/core';

export type SiteLocaleNavigate = (url: string) => Promise<unknown>;

export const SITE_LOCALE_NAVIGATE = new InjectionToken<SiteLocaleNavigate>('SITE_LOCALE_NAVIGATE');

type ClickModifiers = Pick<
  MouseEvent,
  'button' | 'defaultPrevented' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'
>;

type LinkTarget = Pick<
  HTMLAnchorElement,
  'origin' | 'pathname' | 'search' | 'hash' | 'target' | 'hasAttribute'
>;

interface AppDocument {
  readonly baseURI: string;
  readonly location: Pick<Location, 'origin'>;
}

export function isPlainPrimaryClick(event: ClickModifiers): boolean {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function appUrl(link: LinkTarget, document: AppDocument): string | null {
  if (link.hasAttribute('download')) return null;
  if (link.target && link.target !== '_self') return null;
  const base = new URL(document.baseURI);
  if (link.origin !== document.location.origin || link.origin !== base.origin) return null;
  const root = base.pathname.slice(0, base.pathname.lastIndexOf('/') + 1);
  if (!link.pathname.startsWith(root)) return null;
  return `/${link.pathname.slice(root.length)}${link.search}${link.hash}`;
}
