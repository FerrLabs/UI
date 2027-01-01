import { describe, expect, it } from 'vitest';
import { appUrl, isPlainPrimaryClick } from './site-locale-navigation';

const plain = {
  button: 0,
  defaultPrevented: false,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};

function link(href: string, attributes: Record<string, string> = {}) {
  const url = new URL(href, 'https://site.test/');
  return {
    origin: url.origin,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    target: attributes['target'] ?? '',
    hasAttribute: (name: string) => name in attributes,
  };
}

function page(baseURI = 'https://site.test/') {
  return { baseURI, location: { origin: 'https://site.test' } };
}

describe('isPlainPrimaryClick', () => {
  it('takes an unmodified primary click', () => {
    expect(isPlainPrimaryClick(plain)).toBe(true);
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const)(
    'leaves a click with %s to the browser',
    (modifier) => {
      expect(isPlainPrimaryClick({ ...plain, [modifier]: true })).toBe(false);
    },
  );

  it('leaves the other buttons to the browser', () => {
    expect(isPlainPrimaryClick({ ...plain, button: 1 })).toBe(false);
    expect(isPlainPrimaryClick({ ...plain, button: 2 })).toBe(false);
  });

  it('leaves a click another handler already cancelled', () => {
    expect(isPlainPrimaryClick({ ...plain, defaultPrevented: true })).toBe(false);
  });
});

describe('appUrl', () => {
  it('keeps the path, the query and the fragment of a same-origin link', () => {
    expect(appUrl(link('/fr/docs?tab=cli#install'), page())).toBe('/fr/docs?tab=cli#install');
  });

  it('drops the trailing slash of the path, which the router would not match', () => {
    expect(appUrl(link('/fr/docs/?a=1#b'), page())).toBe('/fr/docs?a=1#b');
    expect(appUrl(link('/features/'), page())).toBe('/features');
    expect(appUrl(link('/fr/'), page())).toBe('/fr');
  });

  it('keeps the root address', () => {
    expect(appUrl(link('/'), page())).toBe('/');
    expect(appUrl(link('/?a=1#b'), page())).toBe('/?a=1#b');
    expect(appUrl(link('/app/'), page('https://site.test/app/'))).toBe('/');
  });

  it('returns the address relative to the base href', () => {
    expect(appUrl(link('/app/fr/docs/'), page('https://site.test/app/'))).toBe('/fr/docs');
  });

  it('refuses a link outside the base href', () => {
    expect(appUrl(link('/fr/'), page('https://site.test/app/'))).toBeNull();
  });

  it('refuses a page without a base element, where the base is the page itself', () => {
    expect(appUrl(link('/fr/'), page('https://site.test/docs/install/'))).toBeNull();
  });

  describe('with the base href of the location strategy', () => {
    const unbased = page('https://site.test/docs/install/');

    it('prefers it to the document base', () => {
      expect(appUrl(link('/app/fr/docs/'), unbased, '/app/')).toBe('/fr/docs');
      expect(appUrl(link('/fr/'), unbased, '/')).toBe('/fr');
    });

    it('reads a base href without a trailing slash as a folder', () => {
      expect(appUrl(link('/app/fr/'), unbased, '/app')).toBe('/fr');
      expect(appUrl(link('/application/fr/'), unbased, '/app')).toBeNull();
    });

    it('takes the origin Angular falls back to when the page has no base element', () => {
      expect(appUrl(link('/fr/'), unbased, 'https://site.test')).toBe('/fr');
    });

    it('refuses a link outside it', () => {
      expect(appUrl(link('/fr/'), page(), '/app/')).toBeNull();
    });

    it('refuses an absolute base href on another origin', () => {
      expect(appUrl(link('/fr/'), page(), 'https://cdn.test/')).toBeNull();
    });

    it('falls back to the document base when it is empty', () => {
      expect(appUrl(link('/fr/'), page(), '')).toBe('/fr');
      expect(appUrl(link('/fr/'), unbased, null)).toBeNull();
    });
  });

  it('refuses another origin', () => {
    expect(appUrl(link('https://other.test/fr/'), page())).toBeNull();
  });

  it('refuses a base element that points at another origin', () => {
    expect(appUrl(link('/fr/'), page('https://cdn.test/'))).toBeNull();
  });

  it('refuses a link that opens elsewhere or downloads', () => {
    expect(appUrl(link('/fr/', { target: '_blank' }), page())).toBeNull();
    expect(appUrl(link('/fr/', { download: '' }), page())).toBeNull();
  });

  it('takes a link that targets its own frame', () => {
    expect(appUrl(link('/fr/', { target: '_self' }), page())).toBe('/fr');
  });
});
