import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_PREFERENCE_KEY, rememberLocale } from './locale-preference';

describe('rememberLocale', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stores the locale under the key the site redirect script reads', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    rememberLocale('fr');
    expect(LOCALE_PREFERENCE_KEY).toBe('lang-pref');
    expect(setItem).toHaveBeenCalledExactlyOnceWith('lang-pref', 'fr');
  });

  it('tolerates a storage that refuses writes', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    });
    expect(() => rememberLocale('en')).not.toThrow();
  });

  it('tolerates a missing storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(() => rememberLocale('en')).not.toThrow();
  });
});
