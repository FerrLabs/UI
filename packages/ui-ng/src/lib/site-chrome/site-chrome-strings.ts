import type { SiteLocale } from './site-chrome.model';

export interface SiteChromeStrings {
  readonly skipToContent: string;
  readonly localeUnavailable: string;
}

const STRINGS: Record<SiteLocale, SiteChromeStrings> = {
  en: {
    skipToContent: 'Skip to content',
    localeUnavailable: 'Not available in this language',
  },
  fr: {
    skipToContent: 'Aller au contenu',
    localeUnavailable: 'Indisponible dans cette langue',
  },
  de: {
    skipToContent: 'Zum Inhalt springen',
    localeUnavailable: 'In dieser Sprache nicht verfügbar',
  },
  es: {
    skipToContent: 'Saltar al contenido',
    localeUnavailable: 'No disponible en este idioma',
  },
  it: {
    skipToContent: 'Vai al contenuto',
    localeUnavailable: 'Non disponibile in questa lingua',
  },
  pt: {
    skipToContent: 'Saltar para o conteúdo',
    localeUnavailable: 'Não disponível neste idioma',
  },
  nl: {
    skipToContent: 'Naar de inhoud',
    localeUnavailable: 'Niet beschikbaar in deze taal',
  },
  ja: {
    skipToContent: 'コンテンツへスキップ',
    localeUnavailable: 'この言語では利用できません',
  },
};

export function siteChromeStrings(locale: SiteLocale): SiteChromeStrings {
  return STRINGS[locale];
}
