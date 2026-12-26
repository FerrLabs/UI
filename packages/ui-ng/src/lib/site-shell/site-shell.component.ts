import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  LOCALE_ID,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { SiteNavbarComponent } from '../site-navbar/site-navbar.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { SiteLocaleBannerComponent } from '../site-locale-banner/site-locale-banner.component';
import {
  DEFAULT_LOCALE,
  SITE_CHROME,
  siteLocales,
  localeSwitchHref,
  resolveSiteLocale,
} from '../site-chrome/site-chrome.model';
import { injectSitePath } from '../site-chrome/site-path';
import { siteChromeStrings } from '../site-chrome/site-chrome-strings';
import {
  toLocaleOptions,
  type SiteLocaleAlternates,
} from '../site-locale-picker/site-locale-option';

@Component({
  selector: 'flr-site-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteLocaleBannerComponent, SiteNavbarComponent, SiteFooterComponent],
  template: `
    <a class="skip-link" [href]="skipHref()" (click)="skipTo(main, $event)">{{ skipLabel }}</a>
    <flr-site-navbar [localeAlternates]="localeAlternates()" />
    <main #main id="main" tabindex="-1"><ng-content /></main>
    <flr-site-footer />
    @if (hasLocaleChoice) {
      <flr-site-locale-banner [path]="path()" [localeAlternates]="localeAlternates()" />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    main {
      flex: 1 0 auto;
    }
    main:focus {
      outline: none;
    }
    .skip-link {
      position: absolute;
      left: 16px;
      top: 16px;
      z-index: 60;
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 16px;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      background: var(--color-ink, #1e293b);
      color: var(--color-paper, #f8fafc);
      font-size: 14px;
      text-decoration: none;
    }
    .skip-link:not(:focus) {
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      min-height: 0;
      padding: 0;
      overflow: hidden;
      white-space: nowrap;
    }
  `,
})
export class SiteShellComponent {
  readonly title = input('');
  readonly description = input('');
  readonly canonical = input<string | null>(null);
  readonly localeAlternates = input<SiteLocaleAlternates>({});

  private readonly chrome = inject(SITE_CHROME);
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly locale = resolveSiteLocale(this.chrome, inject(LOCALE_ID));

  protected readonly hasLocaleChoice = siteLocales(this.chrome).length > 1;
  protected readonly path = injectSitePath();
  protected readonly skipLabel = siteChromeStrings(this.locale).skipToContent;
  protected readonly skipHref = computed(
    () => `${localeSwitchHref(this.locale, this.barePath(), siteLocales(this.chrome))}#main`,
  );

  private readonly barePath = computed(() => this.path().split(/[?#]/)[0] || '/');

  constructor() {
    effect(() => {
      const title = this.title();
      const description = this.description();
      const path = this.barePath();
      const canonical =
        this.canonical() ??
        `${this.chrome.origin}${localeSwitchHref(this.locale, path, siteLocales(this.chrome))}`;

      if (title) {
        this.titleService.setTitle(title);
        this.meta.updateTag({ property: 'og:title', content: title });
        this.meta.updateTag({ name: 'twitter:title', content: title });
      }
      if (description) {
        this.meta.updateTag({ name: 'description', content: description });
        this.meta.updateTag({ property: 'og:description', content: description });
        this.meta.updateTag({ name: 'twitter:description', content: description });
      }
      this.setLink('canonical', canonical);
      this.meta.updateTag({ property: 'og:url', content: canonical });
      this.setAlternates(path, this.localeAlternates());
    });
  }

  protected skipTo(main: HTMLElement, event: Event): void {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  }

  private setAlternates(barePath: string, alternates: SiteLocaleAlternates): void {
    const locales = siteLocales(this.chrome);
    if (locales.length < 2) {
      return;
    }

    const hrefs = toLocaleOptions(locales, barePath, alternates).map(
      (option) => [option.code, option.unavailable ? null : this.absolute(option.href)] as const,
    );
    for (const [locale, href] of hrefs) {
      this.setLink('alternate', href, locale);
    }
    const fallback = locales.includes(DEFAULT_LOCALE)
      ? hrefs.find(([locale]) => locale === DEFAULT_LOCALE)?.[1]
      : this.absolute(localeSwitchHref(DEFAULT_LOCALE, barePath, locales));
    this.setLink('alternate', fallback ?? hrefs.find(([, href]) => href)?.[1] ?? null, 'x-default');
  }

  private absolute(href: string): string {
    return new URL(href, this.chrome.origin).href;
  }

  private setLink(rel: string, href: string | null, hreflang?: string): void {
    const head = this.document.head;
    const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
    let link = head.querySelector<HTMLLinkElement>(selector);
    if (!href) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', rel);
      if (hreflang) link.setAttribute('hreflang', hreflang);
      head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
