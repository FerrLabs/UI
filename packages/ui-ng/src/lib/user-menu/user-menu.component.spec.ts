import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { UserMenuComponent, type UserMenuItem, type UserMenuLocale } from './user-menu.component';

class UserMenuProbe extends UserMenuComponent {
  resolveIcon(markup: string | undefined): SafeHtml | null {
    return this.trustedIcon(markup);
  }
}

const REGISTRY_STYLE_ICONS: readonly string[] = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3"/></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="7" height="9"/><line x1="3" y1="3" x2="10" y2="3"/><polyline points="1,1 2,2"/></svg>',
];

const trusted = (markup: string) => ({ trusted: markup }) as unknown as SafeHtml;

function createProbe(): UserMenuProbe {
  const injector = Injector.create({
    providers: [{ provide: DomSanitizer, useValue: { bypassSecurityTrustHtml: trusted } }],
  });
  return runInInjectionContext(injector, () => new UserMenuProbe());
}

describe('UserMenuComponent icon', () => {
  const menu = createProbe();

  it('injects registry style svg unchanged', () => {
    for (const markup of REGISTRY_STYLE_ICONS) {
      expect(menu.resolveIcon(markup)).toEqual(trusted(markup));
    }
  });

  it.each([
    ['plain text', '⌘'],
    ['emoji', '⚙️'],
    ['empty string', ''],
    ['undefined', undefined],
  ])('keeps %s as text', (_name, value) => {
    expect(menu.resolveIcon(value)).toBeNull();
  });

  it.each([
    ['script element', '<svg><script>alert(1)</script></svg>'],
    ['event handler attribute', '<svg onload="alert(1)"><path d="M0 0"/></svg>'],
    ['foreignObject', '<svg><foreignObject><div></div></foreignObject></svg>'],
    ['non-svg markup', '<img src=x onerror="alert(1)">'],
    ['svg with trailing html', '<svg><path d="M0 0"/></svg><b>x</b>'],
    ['markup embedded in text', 'icon <svg><path d="M0 0"/></svg>'],
  ])('keeps %s as text', (_name, value) => {
    expect(menu.resolveIcon(value)).toBeNull();
  });
});

const SVG_ICON = REGISTRY_STYLE_ICONS[0];
const ITEMS: readonly UserMenuItem[] = [
  { id: 'profile', label: 'Profile', icon: SVG_ICON },
  { id: 'signout', label: 'Sign out', danger: true },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: '⌨', shortcut: '?' },
];
const LOCALES: readonly UserMenuLocale[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
];

interface Row {
  readonly kind: 'item' | 'theme' | 'language';
  readonly separatorAbove: boolean;
  readonly item?: UserMenuItem;
  readonly icon?: SafeHtml | null;
}

interface Internals {
  rows(): readonly Row[];
  view(): 'main' | 'language';
  open(): boolean;
  returned(): boolean;
  text(): Record<string, string>;
  currentLocale(): UserMenuLocale | null;
  onOpenChange(open: boolean): void;
  showLanguages(): void;
  showMain(): void;
  chooseLocale(code: string): void;
  onEscape(event: Pick<Event, 'stopPropagation'>): void;
}

function setup(inputs: Record<string, unknown> = {}) {
  const menu = { syncActiveItem: vi.fn() };
  const languageRow = { focus: vi.fn() };
  const localeRows = LOCALES.map(() => ({ focus: vi.fn() }));
  const component = createComponent(
    UserMenuComponent,
    {
      name: 'Ada Lovelace',
      items: ITEMS,
      locales: LOCALES,
      locale: 'en',
      labels: {},
      menu,
      languageRow,
      localeRows,
      ...inputs,
    },
    { providers: [{ provide: DomSanitizer, useValue: { bypassSecurityTrustHtml: trusted } }] },
  );
  const localeChange = vi.fn();
  component.localeChange.subscribe(localeChange);
  const internals = component as unknown as Internals;
  return { component, internals, menu, languageRow, localeRows, localeChange };
}

describe('UserMenuComponent rows', () => {
  it('orders app items, theme, language, then danger items', () => {
    const { internals } = setup();
    expect(internals.rows().map((row) => row.item?.id ?? row.kind)).toEqual([
      'profile',
      'shortcuts',
      'theme',
      'language',
      'signout',
    ]);
  });

  it('separates the three groups once each', () => {
    const { internals } = setup();
    expect(internals.rows().map((row) => row.separatorAbove)).toEqual([
      false,
      false,
      true,
      false,
      true,
    ]);
  });

  it('hides the language row without locales', () => {
    const { internals } = setup({ locales: [] });
    expect(internals.rows().map((row) => row.kind)).toEqual(['item', 'item', 'theme', 'item']);
  });

  it('keeps the theme row when the app passes no items, without a doubled separator', () => {
    const { internals } = setup({ items: [], locales: [] });
    expect(internals.rows()).toEqual([
      expect.objectContaining({ kind: 'theme', separatorAbove: false }),
    ]);
  });

  it('honours separatorAbove inside a group but not on its first row', () => {
    const { internals } = setup({
      items: [
        { label: 'A', separatorAbove: true },
        { label: 'B', separatorAbove: true },
      ],
    });
    expect(internals.rows().map((row) => row.separatorAbove)).toEqual([false, true, true, false]);
  });

  it('carries the shortcut hint and a trusted svg icon', () => {
    const { internals } = setup();
    const [profile, shortcuts] = internals.rows();
    expect(profile.icon).toEqual(trusted(SVG_ICON));
    expect(shortcuts.item?.shortcut).toBe('?');
  });

  it('falls back to the glyph as text when the icon is not svg', () => {
    const { internals } = setup();
    const shortcuts = internals.rows()[1];
    expect(shortcuts.icon).toBeNull();
    expect(shortcuts.item?.icon).toBe('⌨');
  });
});

describe('UserMenuComponent labels', () => {
  it('merges partial labels over the English defaults', () => {
    const { internals } = setup({ labels: { theme: 'Thème' } });
    expect(internals.text()).toMatchObject({ theme: 'Thème', language: 'Language' });
  });

  it('resolves the current locale, or none for an unknown code', () => {
    expect(setup({ locale: 'fr' }).internals.currentLocale()).toEqual(LOCALES[1]);
    expect(setup({ locale: 'xx' }).internals.currentLocale()).toBeNull();
  });
});

describe('UserMenuComponent language drill-in', () => {
  it('swaps to the language view and focuses the first locale', () => {
    const { component, internals, localeRows, menu } = setup();
    internals.showLanguages();
    expect(internals.view()).toBe('language');
    flushEffects(component);
    expect(localeRows[0].focus).toHaveBeenCalledOnce();
    expect(menu.syncActiveItem).toHaveBeenCalledWith(localeRows[0]);
  });

  it('emits the chosen locale, returns to the main view and refocuses the language row', () => {
    const { component, internals, languageRow, localeChange, menu } = setup();
    internals.showLanguages();
    internals.chooseLocale('fr');
    expect(localeChange).toHaveBeenCalledExactlyOnceWith('fr');
    expect(internals.view()).toBe('main');
    expect(internals.returned()).toBe(true);
    flushEffects(component);
    expect(languageRow.focus).toHaveBeenCalledOnce();
    expect(menu.syncActiveItem).toHaveBeenLastCalledWith(languageRow);
  });

  it('does not emit when the current locale is chosen again', () => {
    const { internals, localeChange } = setup();
    internals.showLanguages();
    internals.chooseLocale('en');
    expect(localeChange).not.toHaveBeenCalled();
    expect(internals.view()).toBe('main');
  });

  it('Escape returns to the main view without closing the menu', () => {
    const { internals } = setup();
    internals.onOpenChange(true);
    internals.showLanguages();
    const stopPropagation = vi.fn();
    internals.onEscape({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(internals.view()).toBe('main');
    expect(internals.open()).toBe(true);
  });

  it('Escape on the main view is left to the menu', () => {
    const { internals } = setup();
    const stopPropagation = vi.fn();
    internals.onEscape({ stopPropagation });
    expect(stopPropagation).not.toHaveBeenCalled();
  });

  it('reopens on the main view after closing from the language view', () => {
    const { internals } = setup();
    internals.onOpenChange(true);
    internals.showLanguages();
    internals.onOpenChange(false);
    expect(internals.open()).toBe(false);
    expect(internals.view()).toBe('main');
    expect(internals.returned()).toBe(false);
  });
});
