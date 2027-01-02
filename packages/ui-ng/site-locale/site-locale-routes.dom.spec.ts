import '@angular/compiler';
import '@angular/localize/init';
import { Location } from '@angular/common';
import {
  Component,
  ErrorHandler,
  inject,
  LOCALE_ID,
  provideZonelessChangeDetection,
  ɵresolveComponentResources,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { clearTranslations } from '@angular/localize';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { NavigationError, provideRouter, Router, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LOCALE } from '@analogjs/router/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_CHROME, SiteNavbarComponent } from '@ferrlabs/ui-ng';
import { chromeConfig } from '../src/lib/testing/site-chrome-fixture';
import { siteLocaleRoutes, type SiteTranslations } from './site-locale-routes';

const FRENCH: SiteTranslations = { greeting: 'Bonjour', menu: 'Navigation' };

const greeting = () => $localize`:@@greeting:Hello`;

let pagesCreated = 0;
let seenByBlockedGuard = '';

@Component({
  selector: 'flr-test-page',
  imports: [SiteNavbarComponent],
  template: `
    <flr-site-navbar />
    <p class="greeting">{{ greeting }}</p>
  `,
})
class Page {
  readonly greeting = greeting();
  readonly menuLabel = inject(SITE_CHROME).labels.menu;
  readonly localeId = inject(LOCALE_ID);
  readonly analogLocale = inject(LOCALE);

  constructor() {
    pagesCreated++;
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

async function setup(loadFrench: () => Promise<SiteTranslations> = () => Promise.resolve(FRENCH)) {
  const load = vi.fn(loadFrench);
  const children: Routes = [
    { path: '', component: Page },
    { path: 'docs', component: Page },
    {
      path: 'blocked',
      component: Page,
      canActivate: [
        () => {
          seenByBlockedGuard = greeting();
          return false;
        },
      ],
    },
  ];
  const routes = siteLocaleRoutes({
    chrome: () =>
      chromeConfig({
        labels: { menu: $localize`:@@menu:Menu`, close: 'Close', openMenu: 'Open menu' },
      }),
    translations: { fr: load },
    children,
  });
  const base = document.createElement('base');
  base.href = '/';
  document.head.append(base);
  await ɵresolveComponentResources(() => Promise.resolve(''));
  TestBed.resetTestEnvironment();
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideRouter(routes)],
  });
  const harness = await RouterTestingHarness.create();
  document.body.append(harness.fixture.nativeElement);
  const router = TestBed.inject(Router);
  const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const go = async (url: string) => {
    const result = await router.navigateByUrl(url);
    await harness.fixture.whenStable();
    return result;
  };
  const page = () => harness.routeDebugElement?.componentInstance as Page;
  const text = () => document.querySelector('.greeting')?.textContent;
  const ogLocale = () =>
    document.head.querySelector('meta[property="og:locale"]')?.getAttribute('content');
  return { harness, router, load, announce, scrollTo, go, page, text, ogLocale, routes, children };
}

describe('siteLocaleRoutes', () => {
  afterEach(() => {
    clearTranslations();
    pagesCreated = 0;
    seenByBlockedGuard = '';
    document.documentElement.removeAttribute('lang');
    document.head.querySelector('base')?.remove();
    document.head.querySelector('meta[property="og:locale"]')?.remove();
    document.body.replaceWith(document.createElement('body'));
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('puts the default locale last so a prefixed address matches its own tree', async () => {
    const { routes } = await setup();
    expect(routes.map((route) => route.path)).toEqual(['fr', '']);
  });

  it('gives each locale its own copy of the child routes', async () => {
    const { routes, children } = await setup();
    const [french, english] = routes.map((route) => route.children ?? []);
    expect(french.map((route) => route.path)).toEqual(children.map((route) => route.path));
    french.forEach((route, index) => {
      expect(route).not.toBe(english[index]);
      expect(route).not.toBe(children[index]);
    });
  });

  it('recreates the page in the target language from English to French and back', async () => {
    const { go, page, text, ogLocale } = await setup();

    await go('/');
    expect(text()).toBe('Hello');
    expect(page().menuLabel).toBe('Menu');
    expect(page().localeId).toBe('en');
    expect(page().analogLocale).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(ogLocale()).toBe('en_US');

    await go('/fr');
    expect(text()).toBe('Bonjour');
    expect(page().menuLabel).toBe('Navigation');
    expect(page().localeId).toBe('fr');
    expect(page().analogLocale).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
    expect(ogLocale()).toBe('fr_FR');

    await go('/');
    expect(text()).toBe('Hello');
    expect(page().menuLabel).toBe('Menu');
    expect(page().localeId).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(ogLocale()).toBe('en_US');
    expect(pagesCreated).toBe(3);
  });

  it('leaves English without a catalogue, so no missing translation is reported', async () => {
    const warn = vi.spyOn(console, 'warn');
    const { go } = await setup();
    await go('/fr');
    await go('/');
    expect(warn).not.toHaveBeenCalled();
  });

  it('loads the French page directly', async () => {
    const { go, text } = await setup();
    await go('/fr/docs');
    expect(text()).toBe('Bonjour');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('keeps the catalogue while navigating inside a locale', async () => {
    const { go, load, text } = await setup();
    await go('/fr');
    await go('/fr/docs');
    expect(load).toHaveBeenCalledTimes(1);
    expect(text()).toBe('Bonjour');
  });

  it('switches without a page load from a language link of the navbar', async () => {
    const { go, harness, text } = await setup();
    await go('/docs');
    const link = document.querySelector<HTMLAnchorElement>('a.nav__mobile-lang[data-lang="fr"]');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link?.dispatchEvent(click);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/fr/docs'));
    await harness.fixture.whenStable();
    expect(click.defaultPrevented).toBe(true);
    expect(text()).toBe('Bonjour');
  });

  it('restores English when a navigation to French is cancelled', async () => {
    const { go, text, ogLocale } = await setup();
    await go('/');
    expect(await go('/fr/blocked')).toBe(false);
    expect(seenByBlockedGuard).toBe('Bonjour');
    expect(greeting()).toBe('Hello');
    expect(text()).toBe('Hello');
    expect(document.documentElement.lang).toBe('en');
    expect(ogLocale()).toBe('en_US');
  });

  it('restores French when a navigation to English is cancelled', async () => {
    const { go } = await setup();
    await go('/fr');
    expect(await go('/blocked')).toBe(false);
    expect(seenByBlockedGuard).toBe('Hello');
    expect(greeting()).toBe('Bonjour');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('ignores a catalogue that arrives after another navigation took over', async () => {
    const slow = deferred<SiteTranslations>();
    const { go, load, router, text } = await setup(() => slow.promise);
    await go('/');
    const toFrench = router.navigateByUrl('/fr');
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    await go('/docs');
    slow.resolve(FRENCH);
    expect(await toFrench).toBe(false);
    await slow.promise;
    expect(greeting()).toBe('Hello');
    expect(text()).toBe('Hello');
    expect(document.documentElement.lang).toBe('en');
  });

  it('stays on the English page when the catalogue fails to load, and recovers', async () => {
    const { go, load, router, text } = await setup();
    await go('/');
    load.mockRejectedValueOnce(new Error('offline'));
    await expect(router.navigateByUrl('/fr')).rejects.toThrow('offline');
    expect(greeting()).toBe('Hello');
    expect(text()).toBe('Hello');
    expect(router.url).toBe('/');
    expect(document.documentElement.lang).toBe('en');

    await go('/fr');
    expect(text()).toBe('Bonjour');
  });

  it('leaves the server-rendered French page alone when its catalogue fails on a direct load', async () => {
    document.documentElement.lang = 'fr';
    const { go, load, router, text } = await setup();
    const handleError = vi
      .spyOn(TestBed.inject(ErrorHandler), 'handleError')
      .mockImplementation(() => undefined);
    const failed = vi.fn();
    router.events.subscribe((event) => event instanceof NavigationError && failed());
    const offline = new Error('offline');
    load.mockRejectedValueOnce(offline);
    const settled = vi.fn();
    router.navigateByUrl('/fr/docs').then(settled, settled);

    await vi.waitFor(() => expect(handleError).toHaveBeenCalledExactlyOnceWith(offline));
    await new Promise((resolve) => setTimeout(resolve));
    expect(settled).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
    expect(router.currentNavigation()).not.toBeNull();
    expect(pagesCreated).toBe(0);
    expect(document.documentElement.lang).toBe('fr');

    await go('/fr');
    expect(settled).toHaveBeenCalledExactlyOnceWith(false);
    expect(text()).toBe('Bonjour');
  });

  it('fails a direct load when the document was not rendered in that locale', async () => {
    const { load, router } = await setup();
    load.mockRejectedValueOnce(new Error('offline'));
    await expect(router.navigateByUrl('/fr/docs')).rejects.toThrow('offline');
    expect(pagesCreated).toBe(0);
  });

  it('moves focus to the language picker and announces the new language', async () => {
    const { go, announce } = await setup();
    await go('/');
    expect(announce).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);

    await go('/fr');
    const trigger = document.querySelector('flr-site-locale-picker button');
    expect(trigger).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(announce).toHaveBeenCalledExactlyOnceWith('Langue: Français');
  });

  it('keeps the announcement out of view on a site that ships no CDK stylesheet', async () => {
    const { go } = await setup();
    await go('/');
    await go('/fr');

    const announcement = document.querySelector('.cdk-live-announcer-element');
    await vi.waitFor(() => expect(announcement?.textContent).toBe('Langue: Français'));
    const style = getComputedStyle(announcement as Element);
    expect(style.position).toBe('absolute');
    expect(style.height).toBe('1px');
    expect(style.overflow).toBe('hidden');
  });

  it('starts the new page at the top before it moves focus, as a page load does', async () => {
    const { go, scrollTo } = await setup();
    await go('/');
    let focusedWhenScrolled: Element | null = null;
    scrollTo.mockImplementation(() => {
      focusedWhenScrolled = document.activeElement;
    });

    await go('/fr');
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, left: 0, behavior: 'instant' });
    expect(focusedWhenScrolled).toBe(document.body);
    expect(document.activeElement).toBe(document.querySelector('flr-site-locale-picker button'));
  });

  it('neither moves focus, scrolls nor announces inside a locale', async () => {
    const { go, announce, scrollTo } = await setup();
    await go('/fr');
    await go('/fr/docs');
    expect(announce).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it('announces but leaves focus and scroll alone when the browser history changes the language', async () => {
    const { go, announce, scrollTo, harness, router } = await setup();
    router.setUpLocationChangeListener();
    await go('/');
    await go('/fr');
    announce.mockClear();
    scrollTo.mockClear();
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(router.url).toBe('/'));
    await harness.fixture.whenStable();
    expect(announce).toHaveBeenCalledExactlyOnceWith('Language: English');
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });
});
