import type { SiteLocale } from './site-chrome.model';

export const LOCALE_PREFERENCE_KEY = 'lang-pref';

export function rememberLocale(locale: SiteLocale): void {
  try {
    localStorage.setItem(LOCALE_PREFERENCE_KEY, locale);
  } catch {
    return;
  }
}
