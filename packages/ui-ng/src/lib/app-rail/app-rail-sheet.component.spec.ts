import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { createHarness, setInput } from '../testing/component-harness';
import type { AppRailAction, AppRailItem } from './app-rail.component';
import { AppRailSheetComponent } from './app-rail-sheet.component';

class Probe extends AppRailSheetComponent {
  get isOpen(): boolean {
    return this.open();
  }
  show(): void {
    this.open.set(true);
  }
  get label(): string {
    return this.triggerLabel();
  }
  get shown(): AppRailItem | null {
    return this.currentItem();
  }
  suffix(item: AppRailItem): string | null {
    return this.badgeSuffix(item);
  }
  inkOf(item: AppRailItem): string | null {
    return this.ink(item);
  }
  select(item: AppRailItem): void {
    this.onSelect(item);
  }
  act(action: AppRailAction): void {
    this.onAction(action);
  }
}

const ALL: AppRailItem = { id: 'all', label: 'All accounts', href: '/', accent: '#0ea5e9' };
const BILLING: AppRailItem = {
  id: 'billing',
  label: 'Billing',
  href: '/accounts/billing',
  accent: '#fbbf24',
  avatar: { initials: 'BI', color: '#fbbf24' },
  badge: 3,
  badgeLabel: '3 unread',
};

function create(current: string | null = null) {
  const sheet = createHarness().create(() => new Probe());
  setInput(sheet.items, [ALL, BILLING]);
  setInput(sheet.current, current);
  return sheet;
}

describe('AppRailSheetComponent', () => {
  it('names the trigger after the title alone when nothing is current', () => {
    const sheet = create();
    expect(sheet.shown).toBeNull();
    expect(sheet.label).toBe('Switch');
  });

  it('names the current item in the trigger label', () => {
    const sheet = create('billing');
    setInput(sheet.title, 'Accounts');
    expect(sheet.shown).toBe(BILLING);
    expect(sheet.label).toBe('Accounts, current: Billing');
  });

  it('ignores a current id that matches no item', () => {
    expect(create('gone').shown).toBeNull();
  });

  it('completes a numeric badge with the rest of its label for screen readers', () => {
    const sheet = create();
    expect(sheet.suffix(BILLING)).toBe(' unread');
    expect(sheet.suffix({ ...BILLING, badge: '9+', badgeLabel: '12 unread' })).toBe(', 12 unread');
    expect(sheet.suffix({ ...BILLING, badgeLabel: undefined })).toBeNull();
    expect(sheet.suffix(ALL)).toBeNull();
  });

  it('only colours the initials of avatar items', () => {
    const sheet = create();
    expect(sheet.inkOf(BILLING)).toBe('#101012');
    expect(sheet.inkOf(ALL)).toBeNull();
  });

  it('closes and emits when an item is chosen', () => {
    const sheet = create();
    const selected = vi.fn();
    sheet.selected.subscribe(selected);
    sheet.show();
    sheet.select(BILLING);
    expect(sheet.isOpen).toBe(false);
    expect(selected).toHaveBeenCalledExactlyOnceWith(BILLING);
  });

  it('closes and emits when a button item is chosen', () => {
    const sheet = create();
    const selected = vi.fn();
    const actionSelected = vi.fn();
    sheet.selected.subscribe(selected);
    sheet.actionSelected.subscribe(actionSelected);
    const add: AppRailAction = { id: 'add', label: 'Add account', icon: '<svg></svg>' };
    sheet.show();
    sheet.act(add);
    expect(sheet.isOpen).toBe(false);
    expect(actionSelected).toHaveBeenCalledExactlyOnceWith(add);
    expect(selected).not.toHaveBeenCalled();
  });
});
