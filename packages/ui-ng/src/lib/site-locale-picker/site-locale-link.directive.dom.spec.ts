import '@angular/compiler';
import { Component } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderBrowserFixture } from '../testing/dom-harness';
import { SiteLocaleLinkDirective } from './site-locale-link.directive';
import { SITE_LOCALE_NAVIGATE, type SiteLocaleNavigate } from './site-locale-navigation';

const site: { navigate: SiteLocaleNavigate | null } = { navigate: null };

@Component({
  selector: 'flr-locale-link-host',
  imports: [SiteLocaleLinkDirective],
  providers: [{ provide: SITE_LOCALE_NAVIGATE, useFactory: () => site.navigate }],
  template: `
    <a flrSiteLocaleLink="Français" locale="fr" href="/fr/docs/">Français</a>
    <a flrSiteLocaleLink="Deutsch" locale="de" href="/de/docs/" pageLoad>Deutsch</a>
  `,
})
class LinkHost {}

async function render(navigate: SiteLocaleNavigate | null) {
  site.navigate = navigate;
  const base = document.createElement('base');
  base.href = '/';
  document.head.append(base);
  const fixture = await renderBrowserFixture(LinkHost, {});
  const link = (fixture.nativeElement as HTMLElement).querySelector('a') as HTMLAnchorElement;
  const leftToBrowser: boolean[] = [];
  document.body.addEventListener('click', (event) => {
    leftToBrowser.push(!event.defaultPrevented);
    event.preventDefault();
  });
  return { link, leftToBrowser };
}

function click(link: HTMLAnchorElement, init: MouseEventInit = {}): void {
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
}

describe('SiteLocaleLinkDirective in the DOM', () => {
  afterEach(() => {
    document.head.querySelector('base')?.remove();
    document.body.replaceWith(document.createElement('body'));
    localStorage.clear();
  });

  it('keeps a real href and the language on the link', async () => {
    const { link } = await render(vi.fn().mockResolvedValue(true));
    expect(link.getAttribute('href')).toBe('/fr/docs/');
    expect(link.dataset['lang']).toBe('fr');
  });

  it('hands a plain click to the site navigation instead of loading the page', async () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const { link, leftToBrowser } = await render(navigate);
    click(link);
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs');
    expect(leftToBrowser).toEqual([false]);
    expect(localStorage.getItem('lang-pref')).toBe('fr');
  });

  it('hands a keyboard activation to the site navigation', async () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const { link, leftToBrowser } = await render(navigate);
    link.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs');
    expect(leftToBrowser).toEqual([false]);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }])(
    'lets the browser handle a click with %o',
    async (modifier) => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link, leftToBrowser } = await render(navigate);
      click(link, modifier);
      expect(navigate).not.toHaveBeenCalled();
      expect(leftToBrowser).toEqual([true]);
      expect(localStorage.getItem('lang-pref')).toBe('fr');
    },
  );

  it('lets the browser follow a link marked for a page load', async () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const { link, leftToBrowser } = await render(navigate);
    click(link.nextElementSibling as HTMLAnchorElement);
    expect(navigate).not.toHaveBeenCalled();
    expect(leftToBrowser).toEqual([true]);
    expect(localStorage.getItem('lang-pref')).toBe('de');
  });

  it('lets the browser follow the link when the site gives no navigation', async () => {
    const { link, leftToBrowser } = await render(null);
    click(link);
    expect(leftToBrowser).toEqual([true]);
    expect(localStorage.getItem('lang-pref')).toBe('fr');
  });
});
