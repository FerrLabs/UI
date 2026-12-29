import { describe, expect, it } from 'vitest';
import tokens from '../../../../foundation/src/styles/tokens.css?raw';
import css from './landing.component.css?raw';

type Rgb = readonly [number, number, number];

const WHITE: Rgb = [1, 1, 1];
const BLACK: Rgb = [0, 0, 0];

const block = (source: string, opening: string): string => {
  const start = source.indexOf(opening);
  return source.slice(start, source.indexOf('\n}', start));
};

const token = (source: string, name: string): Rgb => {
  const hex = new RegExp(`${name}:\\s*(#[0-9a-f]{6})`).exec(source)?.[1];
  if (!hex) throw new Error(`${name} is not a hex colour`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;
};

const constant = (pattern: RegExp): number => {
  const value = pattern.exec(css)?.[1];
  if (!value) throw new Error(`${pattern} is not in landing.component.css`);
  return Number(value);
};

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const encoded = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

const luminance = (rgb: Rgb): number => {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

type GamutMap = (linearRgb: Rgb) => Rgb;

const linearToOklab = ([r, g, b]: Rgb): Rgb => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const oklabToLinear = ([lightness, a, b]: Rgb): Rgb => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const GAMUT_SLACK = 1e-4;
const CHROMA_STEPS = 24;

const inGamut = (rgb: Rgb) => rgb.every((c) => c >= -GAMUT_SLACK && c <= 1 + GAMUT_SLACK);

const clipped: GamutMap = (rgb) =>
  rgb.map((c) => encoded(Math.min(1, Math.max(0, c)))) as unknown as Rgb;

const chromaReduced: GamutMap = (rgb) => {
  if (inGamut(rgb)) return clipped(rgb);
  const [lightness, a, b] = linearToOklab(rgb);
  let kept = 0;
  let dropped = 1;
  for (let step = 0; step < CHROMA_STEPS; step++) {
    const share = (kept + dropped) / 2;
    if (inGamut(oklabToLinear([lightness, a * share, b * share]))) kept = share;
    else dropped = share;
  }
  return clipped(oklabToLinear([lightness, a * kept, b * kept]));
};

const fillCap = constant(/--flr-landing-tint-on-light: oklch\(from [^)]+\) min\(l, ([\d.]+)\)/);
const floor = constant(/--flr-landing-tint-on-dark: oklch\(from [^)]+\) max\(l, ([\d.]+)\)/);
const markCap = constant(/--flr-landing-mark-on-light: oklch\(from [^)]+\) min\(l, ([\d.]+)\)/);
const labelSwitch = constant(/--flr-landing-on-fill:[^;]*?clamp\(0, \(([\d.]+) - y\)/);
const bandFloor = constant(/--flr-landing-band-tint-on-dark:[^;]*?max\(1, ([\d.]+) \/ y\)/);
const bandCap = constant(/--flr-landing-band-tint-on-light:[^;]*?min\(1, ([\d.]+) \/ y\)/);

const label = (fill: Rgb): Rgb => (luminance(fill) < labelSwitch ? WHITE : BLACK);

const derivedWith = (toGamut: GamutMap) => {
  const withLightness = (rgb: Rgb, clamp: (lightness: number) => number): Rgb => {
    const [lightness, a, b] = linearToOklab(rgb.map(linear) as unknown as Rgb);
    return toGamut(oklabToLinear([clamp(lightness), a, b]));
  };
  const scaled = (rgb: Rgb, factor: number): Rgb =>
    toGamut(rgb.map((c) => linear(c) * factor) as unknown as Rgb);
  const onLight = (accent: Rgb) => withLightness(accent, (l) => Math.min(l, fillCap));
  const onDark = (accent: Rgb) => withLightness(accent, (l) => Math.max(l, floor));
  const markOnLight = (accent: Rgb) => withLightness(accent, (l) => Math.min(l, markCap));
  const onDarkBand = (accent: Rgb): Rgb => {
    const fill = onDark(accent);
    return scaled(fill, Math.max(1, bandFloor / luminance(fill)));
  };
  const onLightBand = (accent: Rgb): Rgb => {
    const fill = onLight(accent);
    const y = luminance(fill);
    return y === 0 ? fill : scaled(fill, Math.min(1, bandCap / y));
  };
  return { onLight, onDark, markOnLight, onDarkBand, onLightBand };
};

type Derived = ReturnType<typeof derivedWith>;

const gamutMaps = [
  { map: 'clipped channels', derived: derivedWith(clipped) },
  { map: 'reduced chroma', derived: derivedWith(chromaReduced) },
];

const lightTheme = block(tokens, '@theme {');
const darkTheme = block(tokens, "html[data-theme='dark'] {");

const themesOf = ({ onLight, onDark, markOnLight, onDarkBand, onLightBand }: Derived) => [
  {
    name: 'light',
    paper: token(lightTheme, '--color-paper'),
    paper2: token(lightTheme, '--color-paper-2'),
    band: token(lightTheme, '--color-ink'),
    fill: onLight,
    mark: markOnLight,
    bandFill: onDarkBand,
  },
  {
    name: 'dark',
    paper: token(darkTheme, '--color-paper'),
    paper2: token(darkTheme, '--color-paper-2'),
    band: token(darkTheme, '--color-ink'),
    fill: onDark,
    mark: onDark,
    bandFill: onLightBand,
  },
];

const cases = gamutMaps.flatMap(({ map, derived }) =>
  themesOf(derived).map((theme) => ({ ...theme, map })),
);

const productAccents = [...lightTheme.matchAll(/--color-(ferr[a-z]+-[a-z]+): (#[0-9a-f]{6})/g)].map(
  ([, name]) => [name, token(lightTheme, `--color-${name}`)] as const,
);

const slate = token(lightTheme, '--color-ferrlabs-slate');
const tunedAccents = productAccents.map(
  ([name, accent]) =>
    [`${name} tuned`, accent.map((c, i) => c * 0.7 + slate[i] * 0.3) as unknown as Rgb] as const,
);

const accents: readonly (readonly [string, Rgb])[] = [
  ...productAccents,
  ...tunedAccents,
  ['black', BLACK],
  ['white', WHITE],
];

describe('landing accent', () => {
  it('covers every product accent of the foundation', () => {
    expect(productAccents.length).toBeGreaterThanOrEqual(8);
  });

  it('declares the dark theme swap for the page and the closing band', () => {
    const dark = block(css, ":host-context(html[data-theme='dark']) {");
    expect(dark).toContain('--flr-landing-fill: var(--flr-landing-tint-on-dark)');
    expect(dark).toContain('--flr-landing-mark: var(--flr-landing-tint-on-dark)');
    expect(dark).toContain('--flr-landing-band-fill: var(--flr-landing-band-tint-on-light)');
  });

  it.each([
    '--flr-landing-mark',
    '--flr-landing-fill',
    '--flr-landing-on-fill',
    '--flr-landing-band-fill',
    '--flr-landing-band-on-fill',
  ])('declares %s on the host, where projected content inherits it', (name) => {
    expect(block(css, ':host {')).toMatch(new RegExp(`\\n\\s*${name}:`));
  });

  it('gives every colour it derives a plain value for a browser without relative colours', () => {
    const plain = css.slice(0, css.indexOf('@supports'));
    expect(plain).not.toMatch(/\bfrom\b/);
    expect(plain).toContain('--flr-landing-fill: var(--flr-landing-tint);');
    expect(plain).toContain('--flr-landing-mark: var(--flr-landing-tint);');
    expect(plain).toContain('--flr-landing-band-fill: var(--flr-landing-tint);');
    expect(plain).toContain(
      '--flr-landing-on-fill: var(--flr-landing-on-accent, var(--color-on-accent, #ffffff));',
    );
    expect(plain).toContain('--flr-landing-band-on-fill: var(--flr-landing-on-fill);');
  });

  it('derives colours only where the expressions it uses are supported', () => {
    const guard = /@supports ([^{]+)\{/.exec(css)?.[1] ?? '';
    expect(guard).toContain(`oklch(from red min(l, ${fillCap}) c h)`);
    expect(guard).toContain(`max(1, ${bandFloor} / y)`);
    expect(guard).toContain(`clamp(0, (${labelSwitch} - y) * 1000, 1)`);
    const derivedRules = css.slice(css.indexOf('@supports'), css.indexOf(':host > *'));
    expect(css.replace(derivedRules, '')).not.toMatch(/\bfrom\b/);
    expect(derivedRules).toContain(":host-context(html[data-theme='dark']) {");
  });

  it('computes the label of the page and of the band from their own fill, unless the site forces it', () => {
    expect(css).toMatch(
      /--flr-landing-on-fill: var\(\s*--flr-landing-on-accent,\s*color\(\s*from var\(--flr-landing-fill\)/,
    );
    expect(css).toMatch(
      /--flr-landing-band-on-fill: var\(\s*--flr-landing-on-accent,\s*color\(\s*from var\(--flr-landing-band-fill\)/,
    );
  });

  describe.each(cases)('$name theme, $map', (theme) => {
    it.each(accents)(
      '%s: the action label meets 4.5:1 on the page and on the band',
      (_n, accent) => {
        for (const fill of [theme.fill(accent), theme.bandFill(accent)]) {
          expect(contrast(label(fill), fill)).toBeGreaterThanOrEqual(4.5);
        }
      },
    );

    it.each(accents)('%s: the action fill meets 3:1 on the closing band', (_n, accent) => {
      expect(contrast(theme.bandFill(accent), theme.band)).toBeGreaterThanOrEqual(3);
    });

    it.each(accents)('%s: step numbers and focus rings meet 3:1 on the page', (_n, accent) => {
      const mark = theme.mark(accent);
      expect(contrast(mark, theme.paper)).toBeGreaterThanOrEqual(3);
      expect(contrast(mark, theme.paper2)).toBeGreaterThanOrEqual(3);
    });
  });

  describe.each(cases.filter((theme) => theme.name === 'dark'))('dark page, $map', (dark) => {
    it.each(accents)('%s: the action fill meets 3:1 on the page', (_n, accent) => {
      expect(contrast(dark.fill(accent), dark.paper)).toBeGreaterThanOrEqual(3);
    });
  });

  it('leaves an accent alone when it is already legible', () => {
    const indigo = token(lightTheme, '--color-ferrtrack-indigo');
    const tuned = indigo.map((c, i) => c * 0.86 + slate[i] * 0.14) as unknown as Rgb;
    const { onLight, onDark, markOnLight } = gamutMaps[0].derived;
    for (const derive of [onLight, onDark, markOnLight]) {
      derive(tuned).forEach((channel, i) => expect(channel).toBeCloseTo(tuned[i], 2));
    }
  });
});
