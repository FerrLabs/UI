import { icons } from '@ferrlabs/ui-foundation';
import { describe, expect, it } from 'vitest';
import { USER_MENU_GLYPHS, type UserMenuGlyph } from './user-menu-glyphs';

describe('user menu glyphs', () => {
  it.each(Object.keys(USER_MENU_GLYPHS) as UserMenuGlyph[])(
    '%s matches the foundation icon',
    (name) => {
      expect(USER_MENU_GLYPHS[name]).toBe(icons[name]);
    },
  );
});
