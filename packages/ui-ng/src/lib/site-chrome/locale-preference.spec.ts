import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_PREFERENCE_KEY, preferredLocale, rememberLocale } from './locale-preference';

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

describe('preferredLocale', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads what rememberLocale stored', () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
    expect(preferredLocale()).toBeNull();
    rememberLocale('fr');
    expect(preferredLocale()).toBe('fr');
  });

  it('has no preference when the storage refuses reads or is missing', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    });
    expect(preferredLocale()).toBeNull();
    vi.stubGlobal('localStorage', undefined);
    expect(preferredLocale()).toBeNull();
  });
});
