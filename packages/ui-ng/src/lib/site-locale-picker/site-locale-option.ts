import { localeEntry, localeSwitchHref, type SiteLocale } from '../site-chrome/site-chrome.model';

export type SiteLocaleAlternates = Partial<Record<SiteLocale, string | null>>;

export interface SiteLocaleOption {
  readonly code: SiteLocale;
  readonly endonym: string;
  readonly href: string;
  readonly unavailable?: boolean;
}

export function toLocaleOptions(
  locales: readonly SiteLocale[],
  path: string,
  alternates: SiteLocaleAlternates = {},
): readonly SiteLocaleOption[] {
  return locales.map((code) => {
    const alternate = alternates[code];
    return {
      code,
      endonym: localeEntry(code).endonym,
      href: alternate ?? localeSwitchHref(code, path, locales),
      unavailable: alternate === null,
    };
  });
}
