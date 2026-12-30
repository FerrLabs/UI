import { describe, expect, it } from 'vitest';
import { toLocaleOptions } from './site-locale-option';

describe('toLocaleOptions', () => {
  it('maps each enabled locale to its endonym and switch href', () => {
    expect(toLocaleOptions(['en', 'fr', 'de', 'ja'], '/de/about?ref=nav')).toEqual([
      { code: 'en', endonym: 'English', href: '/about/?ref=nav', unavailable: false },
      { code: 'fr', endonym: 'Français', href: '/fr/about/?ref=nav', unavailable: false },
      { code: 'de', endonym: 'Deutsch', href: '/de/about/?ref=nav', unavailable: false },
      { code: 'ja', endonym: '日本語', href: '/ja/about/?ref=nav', unavailable: false },
    ]);
  });

  it('keeps the given order and does not strip disabled locale prefixes', () => {
    expect(toLocaleOptions(['fr', 'en'], '/it/x')).toEqual([
      { code: 'fr', endonym: 'Français', href: '/fr/it/x/', unavailable: false },
      { code: 'en', endonym: 'English', href: '/it/x/', unavailable: false },
    ]);
  });

  it('uses the address a page gives for its translation', () => {
    const options = toLocaleOptions(['en', 'fr'], '/journal/hello', {
      fr: '/fr/journal/bonjour/',
    });
    expect(options.map((o) => [o.code, o.href, o.unavailable])).toEqual([
      ['en', '/journal/hello/', false],
      ['fr', '/fr/journal/bonjour/', false],
    ]);
  });

  it('marks a locale the page says it has no translation in', () => {
    const options = toLocaleOptions(['en', 'fr', 'de'], '/journal/hello', { fr: null });
    expect(options.map((o) => [o.code, o.unavailable])).toEqual([
      ['en', false],
      ['fr', true],
      ['de', false],
    ]);
  });

  it('returns no options for no locales', () => {
    expect(toLocaleOptions([], '/')).toEqual([]);
  });
});
