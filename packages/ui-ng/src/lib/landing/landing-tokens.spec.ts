import { describe, expect, it } from 'vitest';
import foundationRules from '../../../../foundation/src/styles/global.css?raw';
import tokens from '../../../../foundation/src/styles/tokens.css?raw';
import closing from './landing-closing.component.css?raw';
import faq from './landing-faq.component.css?raw';
import feature from './landing-feature.component.css?raw';
import hero from './landing-hero.component.css?raw';
import plans from './landing-plans.component.css?raw';
import proof from './landing-proof.component.css?raw';
import shared from './landing-shared.css?raw';
import steps from './landing-steps.component.css?raw';
import visual from './landing-visual.component.css?raw';
import landing from './landing.component.css?raw';

interface TokenUse {
  readonly sheet: string;
  readonly name: string;
  readonly fallback: string | null;
}

const SHEETS: Record<string, string> = {
  closing,
  faq,
  feature,
  hero,
  landing,
  plans,
  proof,
  shared,
  steps,
  visual,
};

const flat = (value: string) =>
  value.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();

const fallbackAt = (css: string, start: number): string | null => {
  if (css[start] !== ',') return null;
  let depth = 0;
  for (let i = start + 1; i < css.length; i++) {
    if (css[i] === '(') depth++;
    if (css[i] === ')' && depth-- === 0) return flat(css.slice(start + 1, i));
  }
  throw new Error('unclosed var()');
};

const usesIn = (sheet: string, css: string): TokenUse[] =>
  [...css.matchAll(/var\(\s*(--[a-z0-9-]+)\s*/g)]
    .filter(([, name]) => !name.startsWith('--flr-landing'))
    .map((match) => ({
      sheet,
      name: match[1],
      fallback: fallbackAt(css, match.index + match[0].length),
    }));

const themeBlock = (opening: string) => {
  const start = tokens.indexOf(opening);
  return tokens.slice(start, tokens.indexOf('\n}', start));
};

const declarations = (block: string) =>
  new Map(
    [...block.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gm)].map(([, name, value]) => [
      name,
      flat(value),
    ]),
  );

const droppable = declarations(themeBlock('@theme {'));
const pinned = declarations(themeBlock('@theme static {'));
const outsideTheme =
  tokens.replace(themeBlock('@theme {'), '').replace(themeBlock('@theme static {'), '') +
  foundationRules;

const everySiteHas = (name: string) =>
  pinned.has(name) ||
  (droppable.has(name) && new RegExp(`var\\(\\s*${name}\\s*[,)]`).test(outsideTheme));

const uses = Object.entries(SHEETS).flatMap(([sheet, css]) => usesIn(sheet, css));
const atRisk = uses.filter((use) => !everySiteHas(use.name));

describe('landing tokens in a site that does not use them itself', () => {
  it('reads the theme of the foundation and the tokens of every landing stylesheet', () => {
    expect(droppable.size).toBeGreaterThan(40);
    expect(pinned.size).toBeGreaterThan(4);
    expect(new Set(uses.map((use) => use.sheet)).size).toBe(Object.keys(SHEETS).length);
  });

  it('reads the on-accent colour of the site only where it cannot compute the label', () => {
    const derived = landing.slice(landing.indexOf('@supports'), landing.indexOf(':host > *'));
    const reads = (css: string) =>
      usesIn('landing', css).filter((use) => use.name === '--color-on-accent');
    expect(reads(derived)).toEqual([]);
    expect(uses.filter((use) => use.name === '--color-on-accent')).toEqual([
      { sheet: 'landing', name: '--color-on-accent', fallback: '#ffffff' },
    ]);
  });

  it('gives a fallback to every token that Tailwind leaves out of such a site', () => {
    expect(atRisk.filter((use) => use.fallback === null)).toEqual([]);
  });

  it('keeps each of those fallbacks equal to the light value of the foundation', () => {
    const drifted = atRisk
      .filter((use) => droppable.has(use.name))
      .filter((use) => use.fallback !== droppable.get(use.name));
    expect(drifted).toEqual([]);
  });
});
