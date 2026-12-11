import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { createHarness } from '../testing/component-harness';
import { AppRailComponent, type AppRailAction, type AppRailItem } from './app-rail.component';

class Probe extends AppRailComponent {
  slug(item: AppRailItem) {
    return this.glyph(item);
  }
  color(item: AppRailItem): string {
    return this.markColor(item);
  }
  label(item: AppRailItem): string {
    return this.itemLabel(item);
  }
  select(item: AppRailItem): void {
    this.onSelect(item);
  }
  kind(item: AppRailItem) {
    return this.visual(item);
  }
  rowAccent(item: AppRailItem): string {
    return this.accent(item);
  }
  inkOf(item: AppRailItem): string | null {
    return this.ink(item);
  }
  count(item: AppRailItem): string | null {
    return this.badge(item);
  }
  tip(item: AppRailItem): string | null {
    return this.tipCaption(item);
  }
  sized(markup: string): string {
    return this.icon(markup);
  }
  textual(item: AppRailItem): boolean {
    return this.hasVisibleText(item);
  }
  act(action: AppRailAction): void {
    this.onAction(action);
  }
}

const account = (over: Partial<AppRailItem> = {}): AppRailItem =>
  item({
    id: 'billing',
    label: 'Billing',
    href: '/accounts/billing',
    accent: '#0ea5e9',
    avatar: { initials: 'BI', color: '#fbbf24' },
    caption: 'billing@orchard-studio.example',
    ...over,
  });

const item = (over: Partial<AppRailItem> = {}): AppRailItem => ({
  id: 'custom',
  label: 'Custom',
  href: '/custom',
  accent: '#7c3aed',
  ...over,
});

const create = () => createHarness().create(() => new Probe());

describe('AppRailComponent', () => {
  it('has sensible defaults', () => {
    const rail = create();
    expect(rail.items()).toEqual([]);
    expect(rail.current()).toBeNull();
    expect(rail.ariaLabel()).toBe('Products');
  });

  describe('glyph', () => {
    it('prefers the explicit product', () => {
      expect(create().slug(item({ id: 'ferrtrack', product: 'ferrlens' }))).toBe('ferrlens');
    });

    it.each([
      'ferrflow',
      'ferrvault',
      'ferrtrack',
      'ferrgrowth',
      'ferragents',
      'ferrfleet',
      'ferrlens',
      'ferrmail',
      'teams',
      'admin',
      'ferrlabs',
    ])('uses the id %s when it names a product', (id) => {
      expect(create().slug(item({ id }))).toBe(id);
    });

    it('falls back to the org mark for unknown ids', () => {
      expect(create().slug(item({ id: 'storybook' }))).toBe('ferrlabs');
    });
  });

  describe('markColor', () => {
    it('keeps readable accents and turns dark ones white', () => {
      const rail = create();
      expect(rail.color(item({ accent: '#f59e0b' }))).toBe('#f59e0b');
      expect(rail.color(item({ accent: '#1e293b' }))).toBe('#ffffff');
    });
  });

  describe('itemLabel', () => {
    it('is the plain label by default', () => {
      expect(create().label(item())).toBe('Custom');
    });

    it('announces a locked item', () => {
      expect(create().label(item({ locked: true }))).toBe('Custom, no active subscription');
    });

    it('announces a new tab link', () => {
      expect(create().label(item({ newTab: true }))).toBe('Custom, opens in a new tab');
    });

    it('announces both, locked first', () => {
      expect(create().label(item({ locked: true, newTab: true }))).toBe(
        'Custom, no active subscription, opens in a new tab',
      );
    });
  });

  describe('non product items', () => {
    it('keeps the logo mark for an item without avatar or icon', () => {
      expect(create().kind(item())).toBe('mark');
      expect(create().inkOf(item())).toBeNull();
      expect(create().rowAccent(item())).toBe('#7c3aed');
    });

    it('renders an avatar in its own colour, ahead of an icon and a product', () => {
      const rail = create();
      const entry = account({ icon: '<svg viewBox="0 0 24 24"></svg>', product: 'ferrlens' });
      expect(rail.kind(entry)).toBe('avatar');
      expect(rail.rowAccent(entry)).toBe('#fbbf24');
    });

    it('picks readable initials for light and dark avatar colours', () => {
      const rail = create();
      expect(rail.inkOf(account())).toBe('#101012');
      expect(rail.inkOf(account({ avatar: { initials: 'BI', color: '#1e293b' } }))).toBe('#ffffff');
    });

    it('turns the initials white on the dimmed tile of a warning item', () => {
      expect(create().inkOf(account({ status: 'warning' }))).toBe('#ffffff');
    });

    it('renders an icon item and sizes its markup to 20 px', () => {
      const rail = create();
      const markup = '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>';
      expect(rail.kind(item({ icon: markup }))).toBe('icon');
      expect(rail.sized(markup)).toBe(
        '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M0 0"/></svg>',
      );
    });

    it.each([
      [12, '12'],
      ['99+', '99+'],
      [0, '0'],
      ['', null],
      [undefined, null],
    ])('shows the badge %j as %j', (badge, shown) => {
      expect(create().count(item({ badge }))).toBe(shown);
    });

    it('puts the caption and the status text in the tooltip', () => {
      const rail = create();
      expect(rail.tip(item())).toBeNull();
      expect(rail.tip(account())).toBe('billing@orchard-studio.example');
      expect(rail.tip(account({ status: 'warning', statusLabel: 'not connecting' }))).toBe(
        'billing@orchard-studio.example, not connecting',
      );
    });

    it('announces caption, status and unread count after the label', () => {
      expect(
        create().label(
          account({
            status: 'warning',
            statusLabel: 'not connecting',
            badge: 3,
            badgeLabel: '3 unread',
          }),
        ),
      ).toBe('Billing, billing@orchard-studio.example, not connecting, 3 unread');
    });

    it('names tiles that show initials or a count through hidden text, not aria-label', () => {
      const rail = create();
      expect(rail.textual(item())).toBe(false);
      expect(rail.textual(item({ icon: '<svg viewBox="0 0 24 24"></svg>' }))).toBe(false);
      expect(rail.textual(item({ badge: 4 }))).toBe(true);
      expect(rail.textual(account())).toBe(true);
    });

    it('announces the raw badge when it has no label', () => {
      expect(create().label(item({ badge: 7 }))).toBe('Custom, 7');
    });

    it('keeps the status silent without a status label', () => {
      expect(create().label(item({ status: 'warning' }))).toBe('Custom');
    });

    it('keeps the locked and new tab announcements last', () => {
      expect(
        create().label(
          item({ statusLabel: 'connected', status: 'ok', locked: true, newTab: true }),
        ),
      ).toBe('Custom, connected, no active subscription, opens in a new tab');
    });
  });

  it('has no button items by default', () => {
    expect(create().actions()).toEqual([]);
  });

  it('emits a button item on its own output, not as a selection', () => {
    const rail = create();
    const selected = vi.fn();
    const actionSelected = vi.fn();
    rail.selected.subscribe(selected);
    rail.actionSelected.subscribe(actionSelected);
    const add: AppRailAction = {
      id: 'add',
      label: 'Add account',
      icon: '<svg viewBox="0 0 24 24"></svg>',
    };
    rail.act(add);
    expect(actionSelected).toHaveBeenCalledExactlyOnceWith(add);
    expect(selected).not.toHaveBeenCalled();
  });

  it('emits the selected item', () => {
    const rail = create();
    const selected = vi.fn();
    rail.selected.subscribe(selected);
    const chosen = item({ id: 'ferrvault' });
    rail.select(chosen);
    expect(selected).toHaveBeenCalledExactlyOnceWith(chosen);
  });
});
