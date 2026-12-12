import { describe, expect, it } from 'vitest';

import globalCss from '../../../foundation/src/styles/global.css?raw';
import css from '../../../foundation/src/styles/tokens.css?raw';

const block = (opening: string): string => {
  const start = css.indexOf(opening);
  return css.slice(start, css.indexOf('\n}', start));
};

const darkBlock = block("html[data-theme='dark'] {");
const themeBlock = block('@theme {');

const declaration = (source: string, name: string): string | undefined =>
  new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'm').exec(source)?.[1];

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const themeTokens = [
  '--color-fg',
  '--color-fg-2',
  '--color-fg-3',
  '--color-bg',
  '--color-bg-2',
  '--color-accent-soft',
  '--color-control-tint',
  '--shadow-card',
  '--shadow-overlay',
  '--shadow-modal',
];

describe('foundation theme tokens', () => {
  it.each(themeTokens)('declares %s in the light theme', (token) => {
    expect(declaration(themeBlock, token)).toBeDefined();
  });

  it.each(themeTokens)('re-declares %s in the dark block', (token) => {
    expect(declaration(darkBlock, token)).toBeDefined();
  });

  it('keeps the light rail dark enough for its white marks and badges', () => {
    const rail = declaration(themeBlock, '--color-app-rail') as string;
    const hover = declaration(themeBlock, '--color-app-rail-hover') as string;
    expect(contrast('#ffffff', rail)).toBeGreaterThanOrEqual(15);
    expect(contrast('#ffffff', hover)).toBeGreaterThanOrEqual(12);
    expect(luminance(hover)).toBeGreaterThan(luminance(rail));
  });

  it('aliases fg and bg onto the ink and paper tokens in dark', () => {
    expect(declaration(darkBlock, '--color-fg')).toBe('var(--color-ink)');
    expect(declaration(darkBlock, '--color-fg-2')).toBe('var(--color-ink-2)');
    expect(declaration(darkBlock, '--color-fg-3')).toBe('var(--color-ink-3)');
    expect(declaration(darkBlock, '--color-bg')).toBe('var(--color-paper)');
    expect(declaration(darkBlock, '--color-bg-2')).toBe('var(--color-paper-2)');
  });

  describe('dark contrast', () => {
    const value = (name: string) => declaration(darkBlock, name) as string;
    const surfaces = {
      bg: value('--color-paper'),
      bg2: value('--color-paper-2'),
      card: value('--color-card'),
    };

    it.each(Object.entries(surfaces))('fg tokens meet 4.5:1 on %s', (_name, surface) => {
      for (const ink of ['--color-ink', '--color-ink-2', '--color-ink-3']) {
        expect(contrast(value(ink), surface)).toBeGreaterThanOrEqual(4.5);
      }
    });
  });

  describe('dark surfaces', () => {
    const value = (name: string) => declaration(darkBlock, name) as string;
    const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

    it.each(['--color-app-sidebar', '--color-app-rail'])(
      'keeps %s darker than the page',
      (token) => {
        expect(luminance(value(token))).toBeLessThan(luminance(value('--color-paper')));
        expect(contrast(value(token), value('--color-paper'))).toBeGreaterThanOrEqual(1.05);
      },
    );

    it.each(['--color-card', '--color-paper-2', '--color-app-bg-2'])(
      'keeps %s lighter than the page',
      (token) => {
        expect(luminance(value(token))).toBeGreaterThan(luminance(value('--color-paper')));
        expect(contrast(value(token), value('--color-paper'))).toBeGreaterThanOrEqual(1.08);
      },
    );

    it('keeps the app surfaces on the paper values', () => {
      expect(value('--color-app-bg')).toBe(value('--color-paper'));
      expect(value('--color-app-bg-2')).toBe(value('--color-paper-2'));
    });

    it.each([
      '--color-paper',
      '--color-paper-2',
      '--color-card',
      '--color-ink',
      '--color-ink-2',
      '--color-ink-3',
      '--color-app-sidebar',
      '--color-app-rail',
      '--color-app-rail-tip',
      '--color-app-rail-hover',
      '--color-code-bg',
      '--color-code-fg',
      '--color-code-comment',
    ])('keeps %s neutral, without a blue cast', (token) => {
      const [r, g, b] = channels(value(token));
      expect(r).toBe(g);
      expect(b - r).toBeGreaterThanOrEqual(0);
      expect(b - r).toBeLessThanOrEqual(9);
    });

    it('bases the rules on the neutral ink', () => {
      for (const token of [
        '--color-rule',
        '--color-rule-strong',
        '--color-card-rule',
        '--color-app-rule',
        '--color-app-rule-strong',
        '--color-app-nav-active',
        '--color-app-nav-hover',
      ]) {
        expect(value(token)).toMatch(/^rgba\(244, 244, 245, 0\.\d+\)$/);
      }
    });
  });
});

describe('display weight', () => {
  const presets = {
    editorial: block('@theme static {'),
    precision: block("html[data-style='precision'] {"),
    soft: block("html[data-style='soft'] {"),
  };
  const families = {
    editorial: declaration(themeBlock, '--font-display'),
    precision: declaration(presets.precision, '--font-display'),
    soft: declaration(presets.soft, '--font-display'),
  };

  it('keeps 900 for the default preset', () => {
    expect(declaration(presets.editorial, '--font-display-weight')).toBe('900');
  });

  it.each(Object.keys(presets) as (keyof typeof presets)[])(
    '%s asks for a weight its display font ships',
    (preset) => {
      const weight = declaration(presets[preset], '--font-display-weight');
      const family = /'([^']+)'/.exec(families[preset] ?? '')?.[1] ?? '';
      const fontPackage = family.toLowerCase().replaceAll(' ', '-');
      expect(weight).toBeDefined();
      expect(globalCss).toContain(`@import '@fontsource/${fontPackage}/${weight}.css';`);
    },
  );
});
