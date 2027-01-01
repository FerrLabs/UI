import '@angular/compiler';
import { LocationStrategy } from '@angular/common';
import { DOCUMENT, ElementRef, type Provider } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHarness, setInput } from '../testing/component-harness';
import { SiteLocaleLinkDirective } from './site-locale-link.directive';
import { SITE_LOCALE_NAVIGATE } from './site-locale-navigation';

const page = { baseURI: 'https://site.test/', location: { origin: 'https://site.test' } };

function setup() {
  const focus = vi.fn();
  const harness = createHarness([
    { provide: ElementRef, useValue: { nativeElement: { focus } } },
    { provide: DOCUMENT, useValue: page },
    { provide: LocationStrategy, useValue: null },
  ]);
  return { link: harness.create(() => new SiteLocaleLinkDirective()), focus };
}

class Probe extends SiteLocaleLinkDirective {
  click(event: Partial<MouseEvent> = {}): void {
    this.choose({ button: 0, ...event } as MouseEvent);
  }
  auxClick(button: number): void {
    this.rememberMiddleClick({ button } as MouseEvent);
  }
}

function anchor(href: string, target = '') {
  const url = new URL(href, 'https://site.test/');
  return {
    href: url.href,
    origin: url.origin,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    target,
    hasAttribute: () => false,
  };
}

describe('SiteLocaleLinkDirective', () => {
  afterEach(() => vi.unstubAllGlobals());

  function probe(providers: Provider[] = [], nativeElement: object = anchor('/fr/')) {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    const assign = vi.fn();
    const link = createHarness([
      { provide: ElementRef, useValue: { nativeElement } },
      { provide: DOCUMENT, useValue: { ...page, location: { ...page.location, assign } } },
      { provide: LocationStrategy, useValue: null },
      ...providers,
    ]).create(() => new Probe());
    setInput(link.locale, 'fr');
    return { link, setItem, assign };
  }

  function routed(navigate: (url: string) => Promise<unknown>, nativeElement?: object) {
    return probe([{ provide: SITE_LOCALE_NAVIGATE, useValue: navigate }], nativeElement);
  }

  it('remembers its locale as the language preference when chosen', () => {
    const { link, setItem } = probe();
    link.click();
    expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
  });

  it('remembers its locale when opened in a new tab with the middle button', () => {
    const { link, setItem } = probe();
    link.auxClick(1);
    expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
  });

  it('does not take a right click for a language choice', () => {
    const { link, setItem } = probe();
    link.auxClick(2);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('leaves the click to the browser when the site gives no navigation', () => {
    const { link } = probe();
    const preventDefault = vi.fn();
    link.click({ preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
  });

  describe('with a site navigation', () => {
    it('navigates in the app on a plain click and still remembers the locale', () => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link, setItem, assign } = routed(navigate, anchor('/fr/docs/?tab=cli#install'));
      const preventDefault = vi.fn();
      link.click({ preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs?tab=cli#install');
      expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
      expect(assign).not.toHaveBeenCalled();
    });

    it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])(
      'leaves a modified click %o to the browser and still remembers the locale',
      (modifier) => {
        const navigate = vi.fn().mockResolvedValue(true);
        const { link, setItem } = routed(navigate);
        const preventDefault = vi.fn();
        link.click({ preventDefault, ...modifier });
        expect(navigate).not.toHaveBeenCalled();
        expect(preventDefault).not.toHaveBeenCalled();
        expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
      },
    );

    it('leaves a link to another origin to the browser', () => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link } = routed(navigate, anchor('https://other.test/fr/'));
      const preventDefault = vi.fn();
      link.click({ preventDefault });
      expect(navigate).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    });

    it('leaves a link that opens in another tab to the browser', () => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link } = routed(navigate, anchor('/fr/', '_blank'));
      const preventDefault = vi.fn();
      link.click({ preventDefault });
      expect(navigate).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    });

    it('leaves a link marked for a page load to the browser and still remembers the locale', () => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link, setItem } = routed(navigate);
      setInput(link.pageLoad, true);
      const preventDefault = vi.fn();
      link.click({ preventDefault });
      expect(navigate).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
      expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
    });

    it('resolves the address against the base href of the location strategy', () => {
      const navigate = vi.fn().mockResolvedValue(true);
      const { link } = probe(
        [
          { provide: SITE_LOCALE_NAVIGATE, useValue: navigate },
          { provide: LocationStrategy, useValue: { getBaseHref: () => '/app/' } },
        ],
        anchor('/app/fr/docs/'),
      );
      link.click({ preventDefault: vi.fn() });
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/fr/docs');
    });

    it('loads the address when the app cannot navigate to it', async () => {
      const navigate = vi.fn().mockRejectedValue(new Error('no route'));
      const { link, assign } = routed(navigate);
      link.click({ preventDefault: vi.fn() });
      await vi.waitFor(() =>
        expect(assign).toHaveBeenCalledExactlyOnceWith('https://site.test/fr/'),
      );
    });

    it('does not reload when the app declines the navigation', async () => {
      const navigate = vi.fn().mockResolvedValue(false);
      const { link, assign } = routed(navigate);
      link.click({ preventDefault: vi.fn() });
      await Promise.resolve();
      await Promise.resolve();
      expect(assign).not.toHaveBeenCalled();
    });
  });

  it('focuses its host anchor', () => {
    const { link, focus } = setup();
    link.focus();
    expect(focus).toHaveBeenCalledOnce();
  });

  it('labels itself with the endonym for typeahead', () => {
    const { link } = setup();
    setInput(link.endonym, 'Français');
    expect(link.getLabel()).toBe('Français');
  });
});
