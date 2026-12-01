import { describe, expect, it } from 'vitest';
import { GLYPHS_16 } from '../icon/glyphs';
import { createComponent } from '../testing/component-harness';
import { StatComponent, type StatDelta } from './stat.component';

interface Internals {
  deltaIcon(): string;
  deltaColor(): string;
}

function setup(inputs: Record<string, unknown> = {}) {
  const stat = createComponent(StatComponent, { label: 'Runs', value: '12', ...inputs });
  return { stat, internals: stat as unknown as Internals };
}

describe('StatComponent', () => {
  it('has no delta and no delta label until given', () => {
    const { stat } = setup();
    expect(stat.delta()).toBeNull();
    expect(stat.deltaLabel()).toBeNull();
    expect(stat.deltaType()).toBe('flat');
  });

  it('carries the comparison label next to the delta', () => {
    const { stat } = setup({ delta: '+12%', deltaType: 'up', deltaLabel: 'vs last month' });
    expect(stat.deltaLabel()).toBe('vs last month');
  });

  it.each<[StatDelta, keyof typeof GLYPHS_16]>([
    ['up', 'arrowUp'],
    ['down', 'arrowDown'],
    ['flat', 'minus'],
  ])('%s delta shows the %s icon', (deltaType, glyph) => {
    expect(setup({ deltaType }).internals.deltaIcon()).toBe(GLYPHS_16[glyph]);
  });

  it('colours an up delta with the accent override and a down delta as danger', () => {
    expect(setup({ deltaType: 'up', accent: '#123456' }).internals.deltaColor()).toBe('#123456');
    expect(setup({ deltaType: 'up' }).internals.deltaColor()).toContain('--color-accent');
    expect(setup({ deltaType: 'down' }).internals.deltaColor()).toContain('--color-danger-text');
  });
});
