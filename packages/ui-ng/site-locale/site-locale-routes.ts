import { inject, LOCALE_ID } from '@angular/core';
import { Router, type Route, type Routes } from '@angular/router';
import { LOCALE } from '@analogjs/router/tokens';
import {
  DEFAULT_LOCALE,
  localeBase,
  provideSiteChrome,
  SITE_LOCALE_NAVIGATE,
  SITE_LOCALE_ROUTED,
  type SiteChromeConfig,
  type SiteLocale,
  type SiteLocaleNavigate,
} from '@ferrlabs/ui-ng';
import { SiteLocaleActivation, type SiteTranslations } from './site-locale-activation';

export type { SiteTranslations } from './site-locale-activation';

type TranslatedLocale = Exclude<SiteLocale, 'en'>;
type LoadTranslations = () => Promise<SiteTranslations>;

export interface SiteLocaleRoutesConfig {
  readonly chrome?: SiteChromeConfig | (() => SiteChromeConfig);
  readonly translations: Readonly<Partial<Record<TranslatedLocale, LoadTranslations>>>;
  readonly children: Routes;
}

function navigateWithRouter(): SiteLocaleNavigate {
  const router = inject(Router);
  return (url) => router.navigateByUrl(url);
}

function ownCopy(routes: Routes): Routes {
  return routes.map((route) => ({
    ...route,
    ...(route.children ? { children: ownCopy(route.children) } : {}),
  }));
}

export function siteLocaleRoutes(config: SiteLocaleRoutesConfig): Routes {
  const translated = Object.entries(config.translations) as [SiteLocale, LoadTranslations][];
  return [...translated, [DEFAULT_LOCALE, null] as const].map(([locale, load]): Route => ({
    path: localeBase(locale).slice(1),
    children: ownCopy(config.children),
    providers: [
      { provide: LOCALE, useValue: locale },
      { provide: LOCALE_ID, useValue: locale },
      { provide: SITE_LOCALE_ROUTED, useValue: true },
      { provide: SITE_LOCALE_NAVIGATE, useFactory: navigateWithRouter },
      ...(config.chrome ? [provideSiteChrome(config.chrome)] : []),
    ],
    canActivate: [() => inject(SiteLocaleActivation).activate(locale, load)],
  }));
}
