import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ErrorHandler,
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import { clearTranslations, loadTranslations } from '@angular/localize';
import { Meta } from '@angular/platform-browser';
import { NavigationCancel, NavigationEnd, NavigationError, Router } from '@angular/router';
import { injectLiveAnnouncer, localeEntry, type SiteLocale } from '@ferrlabs/ui-ng';

export type SiteTranslations = Readonly<Record<string, string>>;

interface LocaleState {
  readonly locale: SiteLocale;
  readonly translations: SiteTranslations | null;
}

interface PendingLocale extends LocaleState {
  readonly navigationId: number;
  readonly fromLink: boolean;
}

const OG_LOCALES: Readonly<Record<SiteLocale, string>> = {
  en: 'en_US',
  fr: 'fr_FR',
  de: 'de_DE',
  es: 'es_ES',
  it: 'it_IT',
  pt: 'pt_PT',
  nl: 'nl_NL',
  ja: 'ja_JP',
};

const FOCUS_TARGETS = 'flr-site-locale-picker button, flr-site-navbar header .nav__toggle';

const NEVER = new Promise<never>(() => undefined);

function useTranslations(translations: SiteTranslations | null): void {
  clearTranslations();
  if (translations) loadTranslations(translations);
}

@Injectable({ providedIn: 'root' })
export class SiteLocaleActivation {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly injector = inject(Injector);
  private readonly errorHandler = inject(ErrorHandler);

  private shown: LocaleState | null = null;
  private pending: PendingLocale | null = null;

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.settle(event.id, (pending) => this.show(pending));
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.settle(event.id, () => useTranslations(this.shown?.translations ?? null));
      }
    });
  }

  async activate(
    locale: SiteLocale,
    load: (() => Promise<SiteTranslations>) | null,
  ): Promise<boolean> {
    const navigation = this.router.currentNavigation();
    const translations = load ? await this.loadOrKeepServerPage(locale, load) : null;
    if (!navigation || this.router.currentNavigation()?.id !== navigation.id) return false;
    useTranslations(translations);
    this.pending = {
      locale,
      translations,
      navigationId: navigation.id,
      fromLink: navigation.trigger === 'imperative',
    };
    return true;
  }

  private async loadOrKeepServerPage(
    locale: SiteLocale,
    load: () => Promise<SiteTranslations>,
  ): Promise<SiteTranslations> {
    try {
      return await load();
    } catch (error) {
      if (this.shown || this.document.documentElement.lang !== locale) throw error;
      this.errorHandler.handleError(error);
      return NEVER;
    }
  }

  private settle(navigationId: number, apply: (pending: PendingLocale) => void): void {
    const pending = this.pending;
    if (pending?.navigationId !== navigationId) return;
    this.pending = null;
    apply(pending);
  }

  private show(pending: PendingLocale): void {
    const previous = this.shown;
    this.shown = pending;
    this.document.documentElement.lang = pending.locale;
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALES[pending.locale] });
    if (!previous || previous.locale === pending.locale) return;
    afterNextRender(
      () => {
        if (pending.fromLink) {
          this.document.defaultView?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          this.focusLanguageControl();
        }
        const entry = localeEntry(pending.locale);
        const liveAnnouncer = runInInjectionContext(this.injector, injectLiveAnnouncer);
        void liveAnnouncer.announce(`${entry.language}: ${entry.endonym}`);
      },
      { injector: this.injector },
    );
  }

  private focusLanguageControl(): void {
    for (const control of this.document.querySelectorAll<HTMLElement>(FOCUS_TARGETS)) {
      control.focus();
      if (this.document.activeElement === control) return;
    }
  }
}
