import { InjectionToken } from '@angular/core';

export type SiteLocaleNavigate = (url: string) => Promise<unknown>;

export const SITE_LOCALE_NAVIGATE = new InjectionToken<SiteLocaleNavigate>('SITE_LOCALE_NAVIGATE');

export const SITE_LOCALE_ROUTED = new InjectionToken<boolean>('SITE_LOCALE_ROUTED', {
  factory: () => false,
});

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

function appBase(document: AppDocument, baseHref?: string | null): URL {
  if (!baseHref) return new URL('.', document.baseURI);
  const base = new URL(baseHref, document.baseURI);
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return base;
}

export function appUrl(
  link: LinkTarget,
  document: AppDocument,
  baseHref?: string | null,
): string | null {
  if (link.hasAttribute('download')) return null;
  if (link.target && link.target !== '_self') return null;
  const base = appBase(document, baseHref);
  if (link.origin !== document.location.origin || link.origin !== base.origin) return null;
  if (!link.pathname.startsWith(base.pathname)) return null;
  const path = link.pathname.slice(base.pathname.length).replace(/\/$/, '');
  return `/${path}${link.search}${link.hash}`;
}
