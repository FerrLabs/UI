import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import {
  createEnvironmentInjector,
  type EnvironmentInjector,
  PLATFORM_ID,
  provideZonelessChangeDetection,
  ɵINJECTOR_SCOPE,
} from '@angular/core';
import { describe, expect, it } from 'vitest';
import { provideTheme } from './provide-theme';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

function bootstrap(stored: string | null, withTheme: boolean) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  };
  const localStorage = { getItem: (key: string) => (key === THEME_STORAGE_KEY ? stored : null) };
  const window = { localStorage };
  const injector = createEnvironmentInjector(
    [
      { provide: ɵINJECTOR_SCOPE, useValue: 'root' },
      provideZonelessChangeDetection(),
      { provide: DOCUMENT, useValue: { defaultView: window, documentElement: root } },
      { provide: PLATFORM_ID, useValue: 'browser' },
      ...(withTheme ? [provideTheme()] : []),
    ],
    createEnvironmentInjector([], null as unknown as EnvironmentInjector),
  );
  return { injector, attributes };
}

describe('provideTheme', () => {
  it('applies the stored theme at bootstrap without anything injecting the service', () => {
    const { attributes } = bootstrap('dark', true);
    expect(attributes.get('data-theme')).toBe('dark');
  });

  it('leaves the document untouched for a light preference', () => {
    const { attributes } = bootstrap('light', true);
    expect(attributes.has('data-theme')).toBe(false);
  });

  it('is what instantiates the service: nothing applies the theme without it', () => {
    const { attributes, injector } = bootstrap('dark', false);
    expect(attributes.has('data-theme')).toBe(false);
    injector.get(ThemeService);
    expect(attributes.get('data-theme')).toBe('dark');
  });
});
