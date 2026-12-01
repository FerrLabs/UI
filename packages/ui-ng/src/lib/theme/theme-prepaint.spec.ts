import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { createHarness } from '../testing/component-harness';
import { THEME_PREPAINT_SCRIPT, THEME_STORAGE_KEY } from './theme-resolution';
import { ThemeService } from './theme.service';

type Storage = 'unset' | 'throws' | string;
type SystemScheme = 'dark' | 'light' | 'unsupported' | 'throws';

interface Case {
  readonly stored: Storage;
  readonly system: SystemScheme;
}

function environment({ stored, system }: Case) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  };
  const getItem = (key: string): string | null => {
    if (stored === 'throws') throw new Error('storage denied');
    return key === THEME_STORAGE_KEY && stored !== 'unset' ? stored : null;
  };
  const matchMedia = (): { matches: boolean } => {
    if (system === 'throws') throw new Error('matchMedia denied');
    return { matches: system === 'dark' };
  };
  return { attributes, root, getItem, matchMedia };
}

function viaScript(testCase: Case): string | undefined {
  const { attributes, root, getItem, matchMedia } = environment(testCase);
  const run = new Function('localStorage', 'matchMedia', 'document', THEME_PREPAINT_SCRIPT);
  run({ getItem }, testCase.system === 'unsupported' ? undefined : matchMedia, {
    documentElement: root,
  });
  return attributes.get('data-theme');
}

function viaService(testCase: Case): string | undefined {
  const { attributes, root, getItem, matchMedia } = environment(testCase);
  const window =
    testCase.system === 'unsupported'
      ? { localStorage: { getItem } }
      : {
          localStorage: { getItem },
          matchMedia: () => ({
            ...matchMedia(),
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
          }),
        };
  const harness = createHarness([
    { provide: DOCUMENT, useValue: { defaultView: window, documentElement: root } },
    { provide: PLATFORM_ID, useValue: 'browser' },
  ]);
  harness.create(() => new ThemeService());
  return attributes.get('data-theme');
}

const stored: readonly Storage[] = ['light', 'dark', 'system', 'sepia', 'unset', 'throws'];
const systems: readonly SystemScheme[] = ['dark', 'light', 'unsupported'];
const cases: readonly Case[] = stored.flatMap((value) =>
  systems.map((scheme) => ({ stored: value, system: scheme })),
);

describe('theme pre-paint script', () => {
  it.each(cases)('resolves like ThemeService for %o', (testCase) => {
    expect(viaScript(testCase)).toBe(viaService(testCase));
  });

  it('sets dark for a stored dark preference over a light system', () => {
    expect(viaScript({ stored: 'dark', system: 'light' })).toBe('dark');
  });

  it('leaves a stored light preference light on a dark system', () => {
    expect(viaScript({ stored: 'light', system: 'dark' })).toBeUndefined();
  });

  it('follows a dark system when nothing is stored', () => {
    expect(viaScript({ stored: 'unset', system: 'dark' })).toBe('dark');
  });

  it('still follows the system when storage throws', () => {
    expect(viaScript({ stored: 'throws', system: 'dark' })).toBe('dark');
  });

  it('still honors storage when matchMedia throws', () => {
    expect(viaScript({ stored: 'dark', system: 'throws' })).toBe('dark');
    expect(viaScript({ stored: 'unset', system: 'throws' })).toBeUndefined();
  });
});
