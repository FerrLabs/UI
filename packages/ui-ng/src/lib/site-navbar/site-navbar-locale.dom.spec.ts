import '@angular/compiler';
import { Component } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_CHROME, type SiteChromeConfig } from '../site-chrome/site-chrome.model';
import { SiteLocaleBannerComponent } from '../site-locale-banner/site-locale-banner.component';
import {
  SITE_LOCALE_NAVIGATE,
  SITE_LOCALE_ROUTED,
} from '../site-locale-picker/site-locale-navigation';
import { SiteLocalePickerComponent } from '../site-locale-picker/site-locale-picker.component';
import { renderBrowserFixture } from '../testing/dom-harness';
import { SiteNavbarComponent } from './site-navbar.component';

const navigate = vi.fn().mockResolvedValue(true);
let localeRouted = false;

const chrome: SiteChromeConfig = {
  origin: 'https://site.test',
  logoSvg: '<svg viewBox="0 0 28 28"></svg>',
  wordmark: 'Site',
  locales: ['en', 'fr'],
  navLinks: [{ label: 'Docs', href: '/docs/' }],
  footer: { tagline: '', backLabel: '', backHref: '/', columns: [], bottomLeft: '' },
  labels: { menu: 'Menu', close: 'Close', openMenu: 'Open menu' },
};

@Component({
  selector: 'flr-chrome-host',
  imports: [SiteNavbarComponent, SiteLocaleBannerComponent, SiteLocalePickerComponent],
  providers: [
    { provide: SITE_LOCALE_NAVIGATE, useValue: navigate },
    { provide: SITE_LOCALE_ROUTED, useFactory: () => localeRouted },
    { provide: SITE_CHROME, useValue: chrome },
  ],
  template: `
    <flr-site-navbar />
    <flr-site-locale-banner path="/docs/" />
    <flr-site-locale-picker
      class="standalone"
      [options]="[{ code: 'fr', endonym: 'Français', href: '/fr/docs/' }]"
      current="en"
      label="Language"
    />
  `,
})
class ChromeHost {}

async function render() {
  vi.stubGlobal('navigator', { languages: ['fr-FR'] });
  const base = document.createElement('base');
  base.href = '/';
  document.head.append(base);
  const fixture = await renderBrowserFixture(ChromeHost, {});
  await fixture.whenStable();
  const leftToBrowser: boolean[] = [];
  document.body.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('a')) return;
    leftToBrowser.push(!event.defaultPrevented);
    event.preventDefault();
  });
  const choose = async (link: HTMLAnchorElement | null | undefined) => {
    expect(link?.dataset['lang']).toBe('fr');
    link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  };
  const open = async (trigger: HTMLButtonElement | null) => {
    trigger?.click();
    await fixture.whenStable();
    return [...document.querySelectorAll<HTMLAnchorElement>('.flr-locale-picker__panel a')].find(
      (link) => link.dataset['lang'] === 'fr',
    );
  };
  return { root: fixture.nativeElement as HTMLElement, leftToBrowser, choose, open };
}

describe('language links of the site chrome with a site navigation', () => {
  afterEach(() => {
    navigate.mockClear();
    localeRouted = false;
    vi.unstubAllGlobals();
    document.head.querySelector('base')?.remove();
    document.body.replaceWith(document.createElement('body'));
    localStorage.clear();
  });

  it('loads the page from the navbar menu', async () => {
    const { root, leftToBrowser, choose } = await render();
    await choose(root.querySelector<HTMLAnchorElement>('a.nav__mobile-lang[data-lang="fr"]'));
    expect(navigate).not.toHaveBeenCalled();
    expect(leftToBrowser).toEqual([true]);
  });

  it('loads the page from the navbar picker', async () => {
    const { root, leftToBrowser, choose, open } = await render();
    await choose(await open(root.querySelector('flr-site-navbar .flr-locale-picker__trigger')));
    expect(navigate).not.toHaveBeenCalled();
    expect(leftToBrowser).toEqual([true]);
  });

  it('loads the page from the suggestion banner', async () => {
    const { root, leftToBrowser, choose } = await render();
    await choose(root.querySelector<HTMLAnchorElement>('a.banner__action'));
    expect(navigate).not.toHaveBeenCalled();
    expect(leftToBrowser).toEqual([true]);
  });

  it('routes the switch from a picker used on its own', async () => {
    const { root, leftToBrowser, choose, open } = await render();
    await choose(await open(root.querySelector('.standalone .flr-locale-picker__trigger')));
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs');
    expect(leftToBrowser).toEqual([false]);
  });

  describe('when the locale follows the route', () => {
    it('routes the switch from the navbar menu', async () => {
      localeRouted = true;
      const { root, leftToBrowser, choose } = await render();
      await choose(root.querySelector<HTMLAnchorElement>('a.nav__mobile-lang[data-lang="fr"]'));
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr');
      expect(leftToBrowser).toEqual([false]);
    });

    it('routes the switch from the navbar picker', async () => {
      localeRouted = true;
      const { root, leftToBrowser, choose, open } = await render();
      await choose(await open(root.querySelector('flr-site-navbar .flr-locale-picker__trigger')));
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr');
      expect(leftToBrowser).toEqual([false]);
    });

    it('routes the switch from the suggestion banner', async () => {
      localeRouted = true;
      const { root, leftToBrowser, choose } = await render();
      await choose(root.querySelector<HTMLAnchorElement>('a.banner__action'));
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs');
      expect(leftToBrowser).toEqual([false]);
    });
  });
});
