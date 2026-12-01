import { icons } from '@ferrlabs/ui-foundation';
import { describe, expect, it } from 'vitest';
import { GLYPHS, GLYPHS_16, type GlyphName } from './glyphs';
import { isTrustedIconMarkup } from './icon-markup';

const names = Object.keys(GLYPHS) as GlyphName[];

describe('glyphs', () => {
  it.each(names)('%s matches the foundation icon', (name) => {
    expect(GLYPHS[name]).toBe(icons[name]);
  });

  it.each(names)('%s has a 16px variant the icon directive accepts', (name) => {
    expect(GLYPHS_16[name]).toContain('<svg width="16" height="16" xmlns');
    expect(GLYPHS_16[name].replace(' width="16" height="16"', '')).toBe(GLYPHS[name]);
    expect(isTrustedIconMarkup(GLYPHS_16[name])).toBe(true);
  });
});
