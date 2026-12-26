import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { GLYPHS, GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import {
  localeEntry,
  SITE_CHROME,
  type SiteLocale,
  siteLocales,
  resolveSiteLocale,
  withLocaleBase,
  withTrailingSlash,
} from '../site-chrome/site-chrome.model';
import { isGithubUrl } from '../site-chrome/github-url';
import { injectSitePath } from '../site-chrome/site-path';
import { toLocaleOptions } from '../site-locale-picker/site-locale-option';
import { SiteLocalePickerComponent } from '../site-locale-picker/site-locale-picker.component';

@Component({
  selector: 'flr-site-navbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SiteLocalePickerComponent, IconMarkupDirective],
  host: {
    '(window:scroll)': 'onScroll()',
  },
  template: `
    <header class="nav" [class.nav--scrolled]="scrolled()">
      <div class="nav__container">
        <a [href]="homeHref" class="nav__brand" translate="no">
          <span class="nav__logo" [flrIconMarkup]="logo"></span>
          <!-- prettier-ignore -->
          <span class="nav__wordmark">{{ wordmark }}@if (wordmarkAccent) {<span class="nav__wordmark-accent">{{ wordmarkAccent }}</span>}</span>
        </a>

        <nav class="nav__desktop">
          @for (link of links; track link.href) {
            @if (link.github) {
              <a
                [href]="link.href"
                target="_blank"
                rel="noreferrer"
                class="nav__link nav__link--icon"
                [attr.aria-label]="link.label"
                [attr.title]="link.label"
                ><span class="nav__link-icon" aria-hidden="true" [flrIconMarkup]="github"></span
              ></a>
            } @else if (link.external) {
              <a [href]="link.href" target="_blank" rel="noreferrer" class="nav__link mono">{{
                link.label
              }}</a>
            } @else {
              <a [href]="link.href" class="nav__link mono">{{ link.label }}</a>
            }
          }

          @if (locales.length > 1) {
            <flr-site-locale-picker
              [options]="localeOptions()"
              [current]="locale"
              [label]="languageLabel"
            />
          }

          @if (cta) {
            <a [href]="cta.href" class="nav__cta mono"
              >{{ cta.label
              }}<span class="nav__cta-icon" aria-hidden="true" [flrIconMarkup]="arrow"></span
            ></a>
          }
        </nav>

        <button
          class="nav__toggle mono"
          type="button"
          [attr.aria-label]="labels.openMenu"
          (click)="mobileOpen.set(true)"
        >
          {{ labels.menu }}
        </button>
      </div>

      @if (mobileOpen()) {
        <div class="nav__mobile">
          <div class="nav__container nav__mobile-bar">
            <a [href]="homeHref" class="nav__brand" translate="no">
              <span class="nav__logo" [flrIconMarkup]="logo"></span>
              <!-- prettier-ignore -->
              <span class="nav__wordmark">{{ wordmark }}@if (wordmarkAccent) {<span class="nav__wordmark-accent">{{ wordmarkAccent }}</span>}</span>
            </a>
            <button class="nav__toggle mono" type="button" (click)="mobileOpen.set(false)">
              {{ labels.close }}
            </button>
          </div>
          <div class="nav__container nav__mobile-list">
            @for (link of links; track link.href; let i = $index) {
              <a [href]="link.href" class="nav__mobile-link" (click)="mobileOpen.set(false)">
                <span class="mono">{{ pad(i + 1) }}</span>{{ link.label }}
              </a>
            }
            @if (locales.length > 1) {
              <div class="nav__mobile-langs" translate="no">
                @for (option of localeOptions(); track option.code) {
                  <a
                    [href]="option.href"
                    class="nav__mobile-lang"
                    [attr.lang]="option.code"
                    [attr.hreflang]="option.code"
                    [attr.aria-current]="option.code === locale ? 'true' : null"
                    >{{ option.endonym }}</a
                  >
                }
              </div>
            }
          </div>
        </div>
      }
    </header>
  `,
  styles: `
    :host {
      display: block;
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .nav {
      background: var(--color-paper, #f8fafc);
      border-bottom: 1px solid transparent;
      transition: border-color 200ms ease;
    }
    .nav--scrolled {
      border-bottom-color: var(--color-rule, rgba(30, 41, 59, 0.14));
    }
    .nav__container {
      max-width: 1440px;
      margin: 0 auto;
      padding: 0 40px;
      display: flex;
      align-items: center;
      height: 72px;
      gap: 24px;
    }
    @media (max-width: 768px) {
      .nav__container {
        padding: 0 20px;
      }
    }
    .nav__brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--accent, #1e293b);
      letter-spacing: -0.01em;
      text-decoration: none;
    }
    .nav__logo {
      display: inline-flex;
      line-height: 0;
    }
    .nav__logo ::ng-deep svg {
      display: block;
      width: 28px;
      height: 28px;
    }
    .nav__wordmark {
      font-family: var(--font-display, 'Fraunces', Georgia, ui-serif, serif);
      font-weight: var(--font-display-weight, 900);
      font-size: 22px;
      letter-spacing: -0.02em;
      color: var(--color-ink, #1e293b);
    }
    .nav__wordmark-accent {
      color: var(--accent, #1e293b);
    }
    .nav__desktop {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-left: auto;
    }
    .nav__link {
      font-size: 13px;
      color: var(--color-ink-2, #475569);
      position: relative;
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 8px;
      text-decoration: none;
    }
    .nav__link::after {
      content: '';
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 8px;
      height: 1px;
      background: var(--accent, #1e293b);
      transform: scaleX(0);
      transform-origin: left;
      transition: transform 220ms ease;
    }
    .nav__link:hover::after {
      transform: scaleX(1);
    }
    .nav__link--icon {
      justify-content: center;
      min-width: 44px;
      padding: 0;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      transition:
        background 180ms,
        color 180ms;
    }
    .nav__link--icon::after {
      content: none;
    }
    .nav__link--icon:hover {
      background: var(--color-paper-2, rgba(30, 41, 59, 0.04));
      color: var(--color-ink, #1e293b);
    }
    .nav__link-icon {
      display: inline-flex;
      line-height: 0;
    }
    .nav__link-icon ::ng-deep svg {
      display: block;
      width: 20px;
      height: 20px;
    }
    .nav__cta {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      letter-spacing: 0.04em;
      box-sizing: border-box;
      min-height: 44px;
      margin-left: 8px;
      padding: 10px 16px;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      background: var(--accent, #1e293b);
      color: var(--color-on-accent, #ffffff);
      text-decoration: none;
      transition: opacity 180ms;
    }
    .nav__cta-icon {
      display: inline-flex;
    }
    .nav__desktop flr-site-locale-picker {
      margin-left: 8px;
    }
    .nav__desktop flr-site-locale-picker + .nav__cta {
      margin-left: 16px;
    }
    .nav__cta:hover {
      opacity: 0.92;
    }
    .nav__toggle {
      display: none;
      margin-left: auto;
      border: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      background: transparent;
      color: var(--color-ink, #1e293b);
      box-sizing: border-box;
      min-height: 44px;
      align-items: center;
      padding: 8px 14px;
      font-size: 13px;
      letter-spacing: 0.04em;
      cursor: pointer;
    }
    @media (max-width: 880px) {
      .nav__desktop {
        display: none;
      }
      .nav__toggle {
        display: inline-flex;
      }
    }
    .nav__mobile {
      position: fixed;
      inset: 0;
      z-index: 100;
      background: var(--color-paper, #f8fafc);
    }
    .nav__mobile-bar {
      justify-content: space-between;
    }
    .nav__mobile-list {
      flex-direction: column;
      align-items: stretch;
      height: auto;
      padding-top: 40px;
      padding-bottom: 40px;
      gap: 0;
    }
    .nav__mobile-link {
      font-family: var(--font-display, 'Fraunces', Georgia, ui-serif, serif);
      font-weight: 700;
      font-size: clamp(40px, 9vw, 72px);
      letter-spacing: -0.03em;
      line-height: 1.04;
      border-bottom: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      padding: 20px 0;
      color: var(--color-ink, #1e293b);
      display: flex;
      align-items: baseline;
      gap: 16px;
      text-decoration: none;
    }
    .nav__mobile-langs {
      margin-top: 32px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .nav__mobile-lang {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      min-height: 44px;
      padding: 8px 16px;
      border: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      border-radius: var(--radius-full, 999px);
      color: var(--color-ink-2, #475569);
      font-size: 14px;
      text-decoration: none;
    }
    .nav__mobile-lang[aria-current='true'] {
      background: var(--color-ink, #1e293b);
      border-color: var(--color-ink, #1e293b);
      color: var(--color-paper, #f8fafc);
    }
    .nav__mobile-link .mono {
      font-size: 12px;
      color: var(--color-ink-3, #64748b);
      letter-spacing: 0.1em;
      font-weight: 400;
    }
  `,
})
export class SiteNavbarComponent {
  private readonly chrome = inject(SITE_CHROME);

  protected readonly logo = this.chrome.logoSvg;
  protected readonly arrow = GLYPHS_16.arrowRight;
  protected readonly github = GLYPHS.github;
  protected readonly locale: SiteLocale = resolveSiteLocale(this.chrome, inject(LOCALE_ID));
  protected readonly wordmark = this.chrome.wordmark;
  protected readonly wordmarkAccent = this.chrome.wordmarkAccent ?? '';
  protected readonly labels = this.chrome.labels;

  protected readonly homeHref = withLocaleBase(this.locale, '/');
  protected readonly links = this.chrome.navLinks.map((link) => ({
    label: link.label,
    href: withTrailingSlash(withLocaleBase(this.locale, link.href)),
    external: link.external ?? false,
    github: isGithubUrl(link.href),
  }));
  protected readonly cta = this.chrome.cta
    ? {
        label: this.chrome.cta.label,
        href: withTrailingSlash(withLocaleBase(this.locale, this.chrome.cta.href)),
      }
    : null;

  protected readonly scrolled = signal(false);
  protected readonly mobileOpen = signal(false);

  protected readonly locales = siteLocales(this.chrome);
  protected readonly languageLabel = this.labels.language ?? localeEntry(this.locale).language;

  protected readonly path = injectSitePath();
  protected readonly localeOptions = computed(() => toLocaleOptions(this.locales, this.path()));

  protected onScroll(): void {
    this.scrolled.set(typeof window !== 'undefined' && window.scrollY > 8);
  }

  protected pad(n: number): string {
    return String(n).padStart(2, '0');
  }
}
