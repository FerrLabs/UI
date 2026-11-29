import '@angular/compiler';
import { signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { isTrustedIconMarkup } from '../icon/icon-markup';
import { MenuComponent } from '../menu/menu.component';
import type { SegmentedOption } from '../segmented/segmented.component';
import { createComponent } from '../testing/component-harness';
import { ThemeService, type ThemePreference } from '../theme/theme.service';
import { UserMenuThemeComponent } from './user-menu-theme.component';
import { DEFAULT_USER_MENU_LABELS } from './user-menu.labels';

interface Internals {
  options(): readonly SegmentedOption[];
  choose(value: string): void;
  onKeydown(event: Pick<KeyboardEvent, 'key' | 'stopPropagation'>): void;
  onFocusin(): void;
}

function setup(withMenu = true) {
  const preference = signal<ThemePreference>('system');
  const theme = {
    preference,
    setPreference: vi.fn((value: ThemePreference) => preference.set(value)),
  };
  const menu = { syncActiveItem: vi.fn() };
  const querySelector = vi.fn();
  const component = createComponent(
    UserMenuThemeComponent,
    { labels: DEFAULT_USER_MENU_LABELS },
    {
      host: { querySelector } as unknown as Partial<HTMLElement>,
      providers: [
        { provide: ThemeService, useValue: theme },
        { provide: DomSanitizer, useValue: { bypassSecurityTrustHtml: (value: string) => value } },
        ...(withMenu ? [{ provide: MenuComponent, useValue: menu }] : []),
      ],
    },
  );
  return { component, internals: component as unknown as Internals, theme, menu, querySelector };
}

describe('UserMenuThemeComponent', () => {
  it('offers system, light and dark with a label and a trusted icon each', () => {
    const { internals } = setup();
    const options = internals.options();
    expect(options.map((option) => [option.value, option.label])).toEqual([
      ['system', 'System'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ]);
    expect(options.every((option) => isTrustedIconMarkup(option.icon ?? ''))).toBe(true);
    expect(new Set(options.map((option) => option.icon)).size).toBe(3);
  });

  it('writes the chosen preference to the theme service', () => {
    const { internals, theme } = setup();
    internals.choose('dark');
    expect(theme.setPreference).toHaveBeenCalledWith('dark');
    expect(theme.preference()).toBe('dark');
  });

  it('ignores a value that is not a theme preference', () => {
    const { internals, theme } = setup();
    internals.choose('sepia');
    expect(theme.setPreference).not.toHaveBeenCalled();
  });

  it.each(['ArrowLeft', 'ArrowRight', 'Home', 'End'])('keeps %s inside the radio group', (key) => {
    const { internals } = setup();
    const stopPropagation = vi.fn();
    internals.onKeydown({ key, stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
  });

  it.each(['ArrowUp', 'ArrowDown', 'Escape', 'Tab'])('lets %s reach the menu', (key) => {
    const { internals } = setup();
    const stopPropagation = vi.fn();
    internals.onKeydown({ key, stopPropagation });
    expect(stopPropagation).not.toHaveBeenCalled();
  });

  it('focuses the checked radio and is never disabled', () => {
    const { component, querySelector } = setup();
    const radio = { focus: vi.fn() };
    querySelector.mockReturnValue(radio);
    component.focus();
    expect(querySelector).toHaveBeenCalledWith('[role="menuitemradio"][tabindex="0"]');
    expect(radio.focus).toHaveBeenCalledOnce();
    expect(component.disabled()).toBe(false);
  });

  it('tells the menu where focus is, and works outside a menu', () => {
    const inside = setup();
    inside.internals.onFocusin();
    expect(inside.menu.syncActiveItem).toHaveBeenCalledWith(inside.component);
    expect(() => setup(false).internals.onFocusin()).not.toThrow();
  });
});
