import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { createHarness } from '../testing/component-harness';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

type MediaListener = (event: { matches: boolean }) => void;

interface Environment {
  readonly stored?: string | null;
  readonly systemDark?: boolean;
  readonly platform?: 'browser' | 'server';
  readonly storage?: 'working' | 'throwing';
  readonly matchMedia?: boolean;
}

function setup(environment: Environment = {}) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: vi.fn((name: string, value: string) => attributes.set(name, value)),
    removeAttribute: vi.fn((name: string) => attributes.delete(name)),
  };
  const values = new Map<string, string>();
  if (environment.stored != null) values.set(THEME_STORAGE_KEY, environment.stored);
  const refuse = () => {
    throw new Error('storage denied');
  };
  const throwing = environment.storage === 'throwing';
  const localStorage = {
    getItem: vi.fn(throwing ? refuse : (key: string) => values.get(key) ?? null),
    setItem: vi.fn(throwing ? refuse : (key: string, value: string) => values.set(key, value)),
  };
  const listeners = new Set<MediaListener>();
  const query = {
    matches: environment.systemDark ?? false,
    addEventListener: vi.fn((_type: string, listener: MediaListener) => listeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: MediaListener) =>
      listeners.delete(listener),
    ),
  };
  const matchMedia = vi.fn(() => query);
  const window = environment.matchMedia === false ? { localStorage } : { localStorage, matchMedia };
  const harness = createHarness([
    { provide: DOCUMENT, useValue: { defaultView: window, documentElement: root } },
    { provide: PLATFORM_ID, useValue: environment.platform ?? 'browser' },
  ]);
  const service = harness.create(() => new ThemeService());
  const setSystemDark = (matches: boolean) =>
    listeners.forEach((listener) => listener({ matches }));
  return {
    service,
    harness,
    attributes,
    root,
    values,
    localStorage,
    matchMedia,
    query,
    listeners,
    setSystemDark,
  };
}

describe('ThemeService', () => {
  it('defaults to system and leaves a light system without the attribute', () => {
    const { service, attributes, matchMedia } = setup();
    expect(service.preference()).toBe('system');
    expect(service.resolved()).toBe('light');
    expect(attributes.has('data-theme')).toBe(false);
    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
  });

  it('applies dark at startup when the system is dark', () => {
    const { service, attributes } = setup({ systemDark: true });
    expect(service.resolved()).toBe('dark');
    expect(attributes.get('data-theme')).toBe('dark');
  });

  it('follows the system live while on system', () => {
    const { service, attributes, setSystemDark } = setup();
    setSystemDark(true);
    expect(service.resolved()).toBe('dark');
    expect(attributes.get('data-theme')).toBe('dark');
    setSystemDark(false);
    expect(service.resolved()).toBe('light');
    expect(attributes.has('data-theme')).toBe(false);
  });

  it('keeps an explicit choice when the system changes', () => {
    const { service, attributes, setSystemDark } = setup();
    service.setPreference('light');
    setSystemDark(true);
    expect(service.resolved()).toBe('light');
    expect(attributes.has('data-theme')).toBe(false);
    service.setPreference('system');
    expect(attributes.get('data-theme')).toBe('dark');
  });

  it('restores a stored preference over the system one', () => {
    const dark = setup({ stored: 'dark' });
    expect(dark.service.preference()).toBe('dark');
    expect(dark.attributes.get('data-theme')).toBe('dark');
    const light = setup({ stored: 'light', systemDark: true });
    expect(light.service.preference()).toBe('light');
    expect(light.attributes.has('data-theme')).toBe(false);
  });

  it('falls back to system on an unknown stored value', () => {
    expect(setup({ stored: 'sepia' }).service.preference()).toBe('system');
  });

  it('persists the preference and toggles the attribute', () => {
    const { service, attributes, values } = setup();
    service.setPreference('dark');
    expect(values.get(THEME_STORAGE_KEY)).toBe('dark');
    expect(attributes.get('data-theme')).toBe('dark');
    service.setPreference('light');
    expect(values.get(THEME_STORAGE_KEY)).toBe('light');
    expect(attributes.has('data-theme')).toBe(false);
  });

  it('still switches theme when storage throws', () => {
    const { service, attributes, localStorage } = setup({ storage: 'throwing' });
    expect(service.preference()).toBe('system');
    expect(() => service.setPreference('dark')).not.toThrow();
    expect(localStorage.setItem).toHaveBeenCalled();
    expect(service.preference()).toBe('dark');
    expect(attributes.get('data-theme')).toBe('dark');
  });

  it('works without matchMedia', () => {
    const { service, attributes } = setup({ matchMedia: false });
    expect(service.resolved()).toBe('light');
    service.setPreference('dark');
    expect(attributes.get('data-theme')).toBe('dark');
  });

  it('touches neither storage, media nor the document on the server', () => {
    const { service, root, localStorage, matchMedia } = setup({
      platform: 'server',
      stored: 'dark',
    });
    service.setPreference('dark');
    expect(localStorage.getItem).not.toHaveBeenCalled();
    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(matchMedia).not.toHaveBeenCalled();
    expect(root.setAttribute).not.toHaveBeenCalled();
    expect(root.removeAttribute).not.toHaveBeenCalled();
  });

  it('stops following the system once destroyed', () => {
    const { harness, listeners } = setup();
    expect(listeners.size).toBe(1);
    harness.injector.destroy();
    expect(listeners.size).toBe(0);
  });
});
