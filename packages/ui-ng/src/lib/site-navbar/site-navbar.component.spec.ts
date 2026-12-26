import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SiteChromeConfig } from '../site-chrome/site-chrome.model';
import { createHarness, setInput } from '../testing/component-harness';
import {
  chromeConfig,
  FakeLocation,
  siteProviders,
  SVG_LOGO,
} from '../testing/site-chrome-fixture';
import { SiteNavbarComponent } from './site-navbar.component';

class Probe extends SiteNavbarComponent {
  get logoHtml() {
    return this.logo;
  }
  get activeLocale() {
    return this.locale;
  }
  get brand() {
    return [this.wordmark, this.wordmarkAccent];
  }
  get home() {
    return this.homeHref;
  }
  get navLinks() {
    return this.links;
  }
  get cta$() {
    return this.cta;
  }
  get isScrolled() {
    return this.scrolled();
  }
  get mobile() {
    return this.mobileOpen;
  }
  get language() {
    return this.languageLabel;
  }
  get options() {
    return this.localeOptions();
  }
  get enabledLocales() {
    return this.locales;
  }
  get menu(): string {
    return this.menuId;
  }
  get unavailable(): string {
    return this.unavailableLabel;
  }
  scroll(): void {
    this.onScroll();
  }
  open(dialog: FakeDialog): void {
    this.openMenu(dialog as unknown as HTMLDialogElement);
  }
  closed(): void {
    this.onMenuClose();
  }
  resize(): void {
    this.closeMenuOnDesktop();
  }
  padded(n: number): string {
    return this.pad(n);
  }
}

class FakeDialog {
  readonly showModal = vi.fn();
  readonly close = vi.fn();
}

function setup(
  config: SiteChromeConfig = chromeConfig(),
  options: { localeId?: string; path?: string; overflow?: string } = {},
) {
  const location = new FakeLocation(options.path ?? '/');
  const root = { style: { overflow: options.overflow ?? '' } };
  const harness = createHarness([
    ...siteProviders(config, location, options.localeId),
    { provide: DOCUMENT, useValue: { documentElement: root } },
  ]);
  return { nav: harness.create(() => new Probe()), location, harness, root };
}

function stubViewport(desktop: boolean) {
  const matchMedia = vi.fn(() => ({ matches: desktop }));
  vi.stubGlobal('window', { matchMedia });
  return matchMedia;
}

describe('SiteNavbarComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  describe('logo', () => {
    it('exposes the configured svg logo', () => {
      expect(setup().nav.logoHtml).toBe(SVG_LOGO);
    });
  });

  describe('locale', () => {
    it('resolves from LOCALE_ID', () => {
      expect(setup(chromeConfig(), { localeId: 'fr-CA' }).nav.activeLocale).toBe('fr');
    });

    it('falls back to the default when the locale is not enabled', () => {
      expect(setup(chromeConfig(), { localeId: 'de' }).nav.activeLocale).toBe('en');
    });

    it('prefixes the home link for non default locales', () => {
      expect(setup(chromeConfig(), { localeId: 'fr' }).nav.home).toBe('/fr/');
      expect(setup().nav.home).toBe('/');
    });
  });

  describe('links', () => {
    it('localises internal links with a trailing slash and leaves external ones alone', () => {
      const { nav } = setup(chromeConfig(), { localeId: 'fr' });
      expect(nav.navLinks.map((l) => l.href)).toEqual([
        '/fr/pricing/',
        'https://docs.test/start',
        '/fr/',
      ]);
    });

    it('flags external links, defaulting to false', () => {
      const { nav } = setup(
        chromeConfig({
          navLinks: [
            { label: 'A', href: '/a' },
            { label: 'B', href: '/b', external: true },
          ],
        }),
      );
      expect(nav.navLinks.map((l) => l.external)).toEqual([false, true]);
    });

    it('flags links to github.com so they render as the GitHub mark', () => {
      const { nav } = setup(
        chromeConfig({
          navLinks: [
            { label: 'Docs', href: '/docs' },
            { label: 'GitHub', href: 'https://github.com/acme/widget', external: true },
            { label: 'Status', href: 'https://status.acme.test', external: true },
          ],
        }),
      );
      expect(nav.navLinks.map((l) => l.github)).toEqual([false, true, false]);
    });

    it('localises the cta', () => {
      expect(setup(chromeConfig(), { localeId: 'fr' }).nav.cta$).toEqual({
        label: 'Start',
        href: '/fr/signup/',
      });
    });

    it('has no cta when none is configured', () => {
      expect(setup(chromeConfig({ cta: null })).nav.cta$).toBeNull();
      expect(setup(chromeConfig({ cta: undefined })).nav.cta$).toBeNull();
    });
  });

  describe('branding', () => {
    it('exposes the wordmark and an empty accent by default', () => {
      expect(setup().nav.brand).toEqual(['Ferr', 'Labs']);
      expect(setup(chromeConfig({ wordmarkAccent: undefined })).nav.brand).toEqual(['Ferr', '']);
    });
  });

  describe('language label', () => {
    it('prefers the configured label', () => {
      const config = chromeConfig({
        labels: { menu: 'm', close: 'c', openMenu: 'o', language: 'Lang' },
      });
      expect(setup(config).nav.language).toBe('Lang');
    });

    it('falls back to the locale catalog entry', () => {
      expect(setup(chromeConfig(), { localeId: 'fr' }).nav.language).toBe('Langue');
      expect(setup().nav.language).toBe('Language');
    });
  });

  describe('locale options', () => {
    it('uses the enabled locales, defaulting to en and fr', () => {
      expect(setup().nav.enabledLocales).toEqual(['en', 'fr']);
      expect(setup(chromeConfig({ locales: undefined })).nav.enabledLocales).toEqual(['en', 'fr']);
      expect(setup(chromeConfig({ locales: [] })).nav.enabledLocales).toEqual(['en', 'fr']);
    });

    it('builds switch links from the current path and follows navigation', () => {
      const { nav, location } = setup(chromeConfig(), { path: '/fr/pricing?ref=a' });
      expect(nav.options.map((o) => [o.code, o.href])).toEqual([
        ['en', '/pricing/?ref=a'],
        ['fr', '/fr/pricing/?ref=a'],
      ]);
      location.navigate('/about');
      expect(nav.options.map((o) => o.href)).toEqual(['/about/', '/fr/about/']);
    });
  });

  describe('page translations', () => {
    it('links to the address the page gives and marks missing translations', () => {
      const { nav } = setup(chromeConfig({ locales: ['en', 'fr', 'de'] }), {
        path: '/journal/hello',
      });
      setInput(nav.localeAlternates, { fr: '/fr/journal/bonjour/', de: null });
      expect(nav.options.map((o) => [o.code, o.href, o.unavailable])).toEqual([
        ['en', '/journal/hello/', false],
        ['fr', '/fr/journal/bonjour/', false],
        ['de', '/de/journal/hello/', true],
      ]);
    });

    it('explains a missing translation in the language of the page', () => {
      expect(setup(chromeConfig(), { localeId: 'fr' }).nav.unavailable).toBe(
        'Indisponible dans cette langue',
      );
      expect(setup().nav.unavailable).toBe('Not available in this language');
    });

    it('prefers the configured explanation', () => {
      const config = chromeConfig({
        labels: { menu: 'm', close: 'c', openMenu: 'o', localeUnavailable: 'Not yet translated' },
      });
      expect(setup(config).nav.unavailable).toBe('Not yet translated');
    });
  });

  describe('mobile menu', () => {
    it('starts closed', () => {
      expect(setup().nav.mobile()).toBe(false);
    });

    it('gives each navbar its own menu id', () => {
      expect(setup().nav.menu).not.toBe(setup().nav.menu);
    });

    it('opens as a modal dialog and locks page scroll', () => {
      const { nav, root } = setup();
      const dialog = new FakeDialog();
      nav.open(dialog);
      expect(dialog.showModal).toHaveBeenCalledOnce();
      expect(nav.mobile()).toBe(true);
      expect(root.style.overflow).toBe('hidden');
    });

    it('restores the page scroll it found once the dialog closes', () => {
      const { nav, root } = setup(chromeConfig(), { overflow: 'clip' });
      nav.open(new FakeDialog());
      nav.closed();
      expect(nav.mobile()).toBe(false);
      expect(root.style.overflow).toBe('clip');
    });

    it('leaves page scroll alone when a close arrives without an open menu', () => {
      const { nav, root } = setup(chromeConfig(), { overflow: 'scroll' });
      nav.closed();
      expect(root.style.overflow).toBe('scroll');
    });

    it('closes when the viewport grows to the desktop layout', () => {
      const { nav } = setup();
      const dialog = new FakeDialog();
      nav.open(dialog);
      const matchMedia = stubViewport(true);
      nav.resize();
      expect(matchMedia).toHaveBeenCalledWith('(min-width: 881px)');
      expect(dialog.close).toHaveBeenCalledOnce();
    });

    it('stays open while the viewport is still narrow', () => {
      const { nav } = setup();
      const dialog = new FakeDialog();
      nav.open(dialog);
      stubViewport(false);
      nav.resize();
      expect(dialog.close).not.toHaveBeenCalled();
    });

    it('ignores a resize while closed', () => {
      const { nav } = setup();
      const matchMedia = stubViewport(true);
      nav.resize();
      expect(matchMedia).not.toHaveBeenCalled();
    });

    it('unlocks page scroll when destroyed while open', () => {
      const { nav, root, harness } = setup();
      nav.open(new FakeDialog());
      harness.injector.destroy();
      expect(root.style.overflow).toBe('');
    });
  });

  describe('scroll state', () => {
    it('is scrolled once past 8px', () => {
      const { nav } = setup();
      const win = { scrollY: 0 };
      vi.stubGlobal('window', win);
      nav.scroll();
      expect(nav.isScrolled).toBe(false);
      win.scrollY = 8;
      nav.scroll();
      expect(nav.isScrolled).toBe(false);
      win.scrollY = 9;
      nav.scroll();
      expect(nav.isScrolled).toBe(true);
      win.scrollY = 0;
      nav.scroll();
      expect(nav.isScrolled).toBe(false);
    });

    it('is not scrolled without a window', () => {
      const { nav } = setup();
      nav.scroll();
      expect(nav.isScrolled).toBe(false);
    });
  });

  it.each([
    [1, '01'],
    [9, '09'],
    [10, '10'],
    [123, '123'],
  ])('pads %i to %s', (n, expected) => {
    expect(setup().nav.padded(n)).toBe(expected);
  });
});
