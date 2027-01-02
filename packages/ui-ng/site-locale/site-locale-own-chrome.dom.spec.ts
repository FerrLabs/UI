import '@angular/compiler';
import '@angular/localize/init';
import { Component, inject, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { clearTranslations } from '@angular/localize';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_CHROME, SiteLocaleLinkDirective } from '@ferrlabs/ui-ng';
import { siteLocaleRoutes, type SiteTranslations } from './site-locale-routes';

const FRENCH: SiteTranslations = { greeting: 'Bonjour' };

@Component({
  selector: 'flr-test-own-navbar-page',
  imports: [SiteLocaleLinkDirective],
  template: `
    <nav>
      <a flrSiteLocaleLink="English" locale="en" href="/docs/">English</a>
      <a flrSiteLocaleLink="Français" locale="fr" href="/fr/docs/">Français</a>
      <a flrSiteLocaleLink="Français" locale="fr" href="/fr/docs/" pageLoad class="reload">
        Français
      </a>
    </nav>
    <p class="greeting">{{ greeting }}</p>
  `,
})
class OwnNavbarPage {
  readonly greeting = $localize`:@@greeting:Hello`;
  readonly chrome = inject(SITE_CHROME, { optional: true });
  readonly localeId = inject(LOCALE_ID);
}

async function setup() {
  const load = vi.fn(() => Promise.resolve(FRENCH));
  const routes = siteLocaleRoutes({
    translations: { fr: load },
    children: [{ path: 'docs', component: OwnNavbarPage }],
  });
  const base = document.createElement('base');
  base.href = '/';
  document.head.append(base);
  TestBed.resetTestEnvironment();
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideRouter(routes)],
  });
  const harness = await RouterTestingHarness.create('/docs');
  document.body.append(harness.fixture.nativeElement);
  const router = TestBed.inject(Router);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const leftToBrowser: boolean[] = [];
  document.body.addEventListener('click', (event) => {
    leftToBrowser.push(!event.defaultPrevented);
    event.preventDefault();
  });
  const page = () => harness.routeDebugElement?.componentInstance as OwnNavbarPage;
  const text = () => document.querySelector('.greeting')?.textContent;
  const click = (selector: string) =>
    document
      .querySelector<HTMLAnchorElement>(selector)
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { harness, router, load, leftToBrowser, page, text, click };
}

describe('siteLocaleRoutes for a site with its own navbar', () => {
  afterEach(() => {
    clearTranslations();
    document.documentElement.removeAttribute('lang');
    document.head.querySelector('base')?.remove();
    document.head.querySelector('meta[property="og:locale"]')?.remove();
    document.body.replaceWith(document.createElement('body'));
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('provides no chrome config when none is given', async () => {
    const { page } = await setup();
    expect(page().chrome).toBeNull();
    expect(page().localeId).toBe('en');
  });

  it('switches without a page load from a language link of the site', async () => {
    const { harness, router, leftToBrowser, page, text, click } = await setup();
    expect(text()).toBe('Hello');

    click('a[data-lang="fr"]');
    await vi.waitFor(() => expect(router.url).toBe('/fr/docs'));
    await harness.fixture.whenStable();

    expect(leftToBrowser).toEqual([false]);
    expect(text()).toBe('Bonjour');
    expect(page().chrome).toBeNull();
    expect(page().localeId).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
    expect(localStorage.getItem('lang-pref')).toBe('fr');

    click('a[data-lang="en"]');
    await vi.waitFor(() => expect(router.url).toBe('/docs'));
    await harness.fixture.whenStable();
    expect(text()).toBe('Hello');
    expect(document.documentElement.lang).toBe('en');
  });

  it('leaves a link marked for a page load to the browser', async () => {
    const { router, load, leftToBrowser, click } = await setup();
    click('a.reload');
    expect(leftToBrowser).toEqual([true]);
    expect(load).not.toHaveBeenCalled();
    expect(router.url).toBe('/docs');
    expect(localStorage.getItem('lang-pref')).toBe('fr');
  });
});
