import { ElementRef, signal } from '@angular/core';
import type { WritableSignal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppRailItem } from '../app-rail/app-rail.component';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { createHarness, setInput } from '../testing/component-harness';
import { AppSwitcherComponent } from './app-switcher.component';
import template from './app-switcher.component.html?raw';

const rowRefs = vi.hoisted(() => ({ signal: undefined as unknown as WritableSignal<unknown[]> }));

vi.mock('@angular/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@angular/core')>();
  rowRefs.signal = actual.signal<unknown[]>([]);
  return { ...actual, viewChildren: () => () => rowRefs.signal() };
});

const KEY_CODES: Record<string, number> = { ArrowUp: 38, ArrowDown: 40, End: 35, Home: 36 };

class Probe extends AppSwitcherComponent {
  get isOpen(): boolean {
    return this.open();
  }
  set isOpen(value: boolean) {
    this.open.set(value);
  }
  get isCustomizing(): boolean {
    return this.customizing();
  }
  get isCompact(): boolean {
    return this.compact();
  }
  get visibleIds(): string[] {
    return this.visibleItems().map((i) => i.id);
  }
  get label(): string | null {
    return this.triggerLabel();
  }
  get currentApp(): AppRailItem | null {
    return this.currentItem();
  }
  get panel(): string {
    return this.panelId;
  }
  doToggle(): void {
    this.toggle();
  }
  doClose(): void {
    this.close();
  }
  doSelect(item: AppRailItem): void {
    this.onSelect(item);
  }
  doCustomize(): void {
    this.openCustomize();
  }
  locked(item: AppRailItem): boolean {
    return this.isLocked(item);
  }
  shown(item: AppRailItem): boolean {
    return this.isShown(item);
  }
  doSetShown(item: AppRailItem, shown: boolean): void {
    this.setShown(item, shown);
  }
  documentClick(target: unknown): void {
    this.onDocumentClick({ target } as unknown as MouseEvent);
  }
  focusOut(next: unknown): void {
    this.onFocusOut({ relatedTarget: next } as unknown as FocusEvent);
  }
  press(key: string): { preventDefault: ReturnType<typeof vi.fn> } {
    const event = {
      key,
      keyCode: KEY_CODES[key] ?? key.toUpperCase().codePointAt(0),
      preventDefault: vi.fn(),
    };
    this.onKeydown(event as unknown as KeyboardEvent);
    return event;
  }
  rowFocused(index: number): void {
    this.onRowFocus(index);
  }
  color(item: AppRailItem): string {
    return this.markColor(item);
  }
  slug(item: AppRailItem): string {
    return this.glyph(item);
  }
  usePanel(contains: (node: unknown) => boolean): void {
    (this as unknown as Record<string, unknown>)['panelRef'] = () => ({
      nativeElement: { contains },
    });
  }
  get panelPositions() {
    return this.positions();
  }
  get panelWidthPx(): number {
    return this.panelWidth();
  }
  toggleOpen(): void {
    this.toggle();
  }
  replaceTrigger(focus: () => void): void {
    (this as unknown as Record<string, unknown>)['trigger'] = () => ({ nativeElement: { focus } });
  }
}

const item = (id: string, over: Partial<AppRailItem> = {}): AppRailItem => ({
  id,
  label: id.toUpperCase(),
  href: `/${id}`,
  accent: '#7c3aed',
  ...over,
});

const apps = [item('ferrlabs'), item('ferrtrack'), item('ferrvault'), item('custom')];

class FakeNode {}

class FakeElement extends FakeNode {
  constructor(readonly closest: (selector: string) => unknown = () => null) {
    super();
  }
}

interface HostOptions {
  contains?: (node: unknown) => boolean;
  activeElement?: unknown;
  shellCollapsed?: boolean;
  width?: number;
}

function setup(options: HostOptions = {}) {
  const providers: { provide: unknown; useValue: unknown }[] = [
    {
      provide: ElementRef,
      useValue: {
        nativeElement: {
          contains: options.contains ?? (() => false),
          offsetWidth: options.width,
          ownerDocument: { activeElement: options.activeElement ?? null },
        },
      },
    },
  ];
  if (options.shellCollapsed !== undefined) {
    providers.push({
      provide: SHELL_CONTEXT,
      useValue: { collapsed: signal(options.shellCollapsed) },
    });
  }
  const harness = createHarness(providers as never);
  const switcher = harness.create(() => new Probe());
  setInput(switcher.items, apps);
  return switcher;
}

describe('AppSwitcherComponent', () => {
  beforeEach(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('Element', FakeElement);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    rowRefs.signal.set([]);
  });

  it('gives each instance a unique panel id', () => {
    expect(setup().panel).not.toBe(setup().panel);
  });

  describe('compact', () => {
    it('is false by default and without a shell', () => {
      expect(setup().isCompact).toBe(false);
    });

    it('follows the collapsed input', () => {
      const switcher = setup();
      setInput(switcher.collapsed, true);
      expect(switcher.isCompact).toBe(true);
    });

    it('follows the shell context', () => {
      expect(setup({ shellCollapsed: true }).isCompact).toBe(true);
      expect(setup({ shellCollapsed: false }).isCompact).toBe(false);
    });
  });

  describe('triggerLabel', () => {
    it('prefers the explicit aria label', () => {
      const switcher = setup();
      setInput(switcher.current, 'ferrtrack');
      setInput(switcher.ariaLabel, 'Apps menu');
      expect(switcher.label).toBe('Apps menu');
    });

    it('is null when expanded with a current app, so the visible text names it', () => {
      const switcher = setup();
      setInput(switcher.current, 'ferrtrack');
      expect(switcher.label).toBeNull();
    });

    it('names the caption and the current app when compact', () => {
      const switcher = setup();
      setInput(switcher.current, 'ferrtrack');
      setInput(switcher.collapsed, true);
      expect(switcher.label).toBe('Switch app, FERRTRACK');
    });

    it('is the caption alone without a current app', () => {
      const switcher = setup();
      expect(switcher.label).toBe('Switch app');
      setInput(switcher.current, 'missing');
      expect(switcher.currentApp).toBeNull();
      expect(switcher.label).toBe('Switch app');
    });
  });

  describe('visibleItems', () => {
    it('hides hidden apps', () => {
      const switcher = setup();
      switcher.hidden.set(['ferrtrack']);
      expect(switcher.visibleIds).toEqual(['ferrlabs', 'ferrvault', 'custom']);
    });

    it('always keeps the org hub and the current app', () => {
      const switcher = setup();
      switcher.hidden.set(['ferrlabs', 'ferrtrack', 'ferrvault']);
      setInput(switcher.current, 'ferrvault');
      expect(switcher.visibleIds).toEqual(['ferrlabs', 'ferrvault', 'custom']);
    });
  });

  describe('open and close', () => {
    it('toggles', () => {
      const switcher = setup();
      switcher.doToggle();
      expect(switcher.isOpen).toBe(true);
      switcher.doToggle();
      expect(switcher.isOpen).toBe(false);
    });

    it('does nothing when closing a closed menu', () => {
      const focus = vi.fn();
      const switcher = setup();
      switcher.replaceTrigger(focus);
      switcher.doClose();
      expect(focus).not.toHaveBeenCalled();
    });

    it('returns focus to the trigger when focus was inside the host', () => {
      const focus = vi.fn();
      const inside = new FakeNode();
      const switcher = setup({ activeElement: inside, contains: (n) => n === inside });
      switcher.replaceTrigger(focus);
      switcher.isOpen = true;
      switcher.doClose();
      expect(switcher.isOpen).toBe(false);
      expect(focus).toHaveBeenCalledOnce();
    });

    it('does not steal focus when it was elsewhere', () => {
      const focus = vi.fn();
      const switcher = setup({ activeElement: new FakeNode(), contains: () => false });
      switcher.replaceTrigger(focus);
      switcher.isOpen = true;
      switcher.doClose();
      expect(switcher.isOpen).toBe(false);
      expect(focus).not.toHaveBeenCalled();
    });

    it('does not steal focus when nothing is focused', () => {
      const focus = vi.fn();
      const switcher = setup({ activeElement: null });
      switcher.replaceTrigger(focus);
      switcher.isOpen = true;
      switcher.doClose();
      expect(focus).not.toHaveBeenCalled();
    });
  });

  describe('actions', () => {
    it('closes and emits the selected item', () => {
      const switcher = setup();
      const emitted: AppRailItem[] = [];
      switcher.selected.subscribe((i) => emitted.push(i));
      switcher.isOpen = true;
      switcher.doSelect(apps[1]);
      expect(switcher.isOpen).toBe(false);
      expect(emitted).toEqual([apps[1]]);
    });

    it('closes the menu and opens the customize dialog', () => {
      const switcher = setup();
      switcher.isOpen = true;
      switcher.doCustomize();
      expect(switcher.isOpen).toBe(false);
      expect(switcher.isCustomizing).toBe(true);
    });
  });

  describe('customize', () => {
    it('locks only the org hub', () => {
      const switcher = setup();
      expect(switcher.locked(apps[0])).toBe(true);
      expect(switcher.locked(apps[1])).toBe(false);
    });

    it('reports the hub as shown even when listed as hidden', () => {
      const switcher = setup();
      switcher.hidden.set(['ferrlabs', 'ferrtrack']);
      expect(switcher.shown(apps[0])).toBe(true);
      expect(switcher.shown(apps[1])).toBe(false);
      expect(switcher.shown(apps[2])).toBe(true);
    });

    it('hides an app without duplicating it', () => {
      const switcher = setup();
      switcher.doSetShown(apps[1], false);
      switcher.doSetShown(apps[1], false);
      expect(switcher.hidden()).toEqual(['ferrtrack']);
    });

    it('shows a hidden app again and keeps the others hidden', () => {
      const switcher = setup();
      switcher.hidden.set(['ferrtrack', 'ferrvault']);
      switcher.doSetShown(apps[1], true);
      expect(switcher.hidden()).toEqual(['ferrvault']);
    });
  });

  describe('document click', () => {
    it('ignores clicks while closed', () => {
      const contains = vi.fn(() => false);
      const switcher = setup({ contains });
      switcher.documentClick({});
      expect(contains).not.toHaveBeenCalled();
    });

    it('closes on a click outside the host', () => {
      const switcher = setup({ contains: () => false });
      switcher.isOpen = true;
      switcher.documentClick(new FakeNode());
      expect(switcher.isOpen).toBe(false);
    });

    it('closes when the target is not a node', () => {
      const switcher = setup({ contains: () => true });
      switcher.isOpen = true;
      switcher.documentClick(null);
      expect(switcher.isOpen).toBe(false);
    });

    it('stays open on a click inside the host', () => {
      const switcher = setup({ contains: () => true });
      switcher.isOpen = true;
      switcher.documentClick(new FakeNode());
      expect(switcher.isOpen).toBe(true);
    });

    it('closes when a footer link inside the host was followed', () => {
      const closest = vi.fn((selector: string) => (selector === '.flr-as__footer a' ? {} : null));
      const target = new FakeElement(closest);
      const switcher = setup({ contains: () => true });
      switcher.isOpen = true;
      switcher.documentClick(target);
      expect(closest).toHaveBeenCalledWith('.flr-as__footer a');
      expect(switcher.isOpen).toBe(false);
    });

    it('stays open for a non footer element inside the host', () => {
      const target = new FakeElement();
      const switcher = setup({ contains: () => true });
      switcher.isOpen = true;
      switcher.documentClick(target);
      expect(switcher.isOpen).toBe(true);
    });
  });

  describe('overlay panel', () => {
    it('stays open when focus moves into the panel', () => {
      const switcher = setup({ contains: () => false });
      switcher.usePanel(() => true);
      switcher.isOpen = true;
      switcher.focusOut(new FakeNode());
      expect(switcher.isOpen).toBe(true);
    });

    it('stays open for a click inside the panel', () => {
      const switcher = setup({ contains: () => false });
      switcher.usePanel(() => true);
      switcher.isOpen = true;
      switcher.documentClick(new FakeNode());
      expect(switcher.isOpen).toBe(true);
    });

    it('closes for a click outside both the host and the panel', () => {
      const switcher = setup({ contains: () => false });
      switcher.usePanel(() => false);
      switcher.isOpen = true;
      switcher.documentClick(new FakeNode());
      expect(switcher.isOpen).toBe(false);
    });

    it('opens below the trigger, as wide as the trigger but never under 244px', () => {
      const wide = setup({ width: 300 });
      wide.toggleOpen();
      expect(wide.panelWidthPx).toBe(300);
      expect(wide.panelPositions).toEqual([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
      ]);
      const narrow = setup({ width: 200 });
      narrow.toggleOpen();
      expect(narrow.panelWidthPx).toBe(244);
    });

    it('opens beside the rail when compact', () => {
      const switcher = setup({ shellCollapsed: true, width: 56 });
      switcher.toggleOpen();
      expect(switcher.panelWidthPx).toBe(244);
      expect(switcher.panelPositions).toEqual([
        { originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top' },
      ]);
    });
  });

  describe('focus leaving the component', () => {
    it('closes when focus moves to an element outside the host', () => {
      const switcher = setup({ contains: () => false });
      switcher.isOpen = true;
      switcher.focusOut(new FakeNode());
      expect(switcher.isOpen).toBe(false);
    });

    it('leaves focus where the user moved it', () => {
      const inside = new FakeNode();
      const focus = vi.fn();
      const switcher = setup({ contains: (node) => node === inside, activeElement: inside });
      switcher.replaceTrigger(focus);
      switcher.isOpen = true;
      switcher.focusOut(new FakeNode());
      expect(switcher.isOpen).toBe(false);
      expect(focus).not.toHaveBeenCalled();
    });

    it('ignores focus changes while the panel is closed', () => {
      const contains = vi.fn(() => false);
      const switcher = setup({ contains });
      switcher.focusOut(new FakeNode());
      expect(switcher.isOpen).toBe(false);
      expect(contains).not.toHaveBeenCalled();
    });

    it('stays open when focus moves inside the host', () => {
      const switcher = setup({ contains: () => true });
      switcher.isOpen = true;
      switcher.focusOut(new FakeNode());
      expect(switcher.isOpen).toBe(true);
    });

    it('stays open when focus goes nowhere, such as a click on the panel background', () => {
      const switcher = setup({ contains: () => false });
      switcher.isOpen = true;
      switcher.focusOut(null);
      expect(switcher.isOpen).toBe(true);
    });
  });

  describe('keyboard navigation in the panel', () => {
    function opened() {
      const switcher = setup();
      const focuses = apps.map(() => vi.fn());
      rowRefs.signal.set(apps.map((_, index) => ({ nativeElement: { focus: focuses[index] } })));
      switcher.doToggle();
      return { switcher, focuses };
    }

    it('moves down from the trigger to the first app, then row by row', () => {
      const { switcher, focuses } = opened();
      const event = switcher.press('ArrowDown');
      expect(focuses[0]).toHaveBeenCalledTimes(1);
      expect(event.preventDefault).toHaveBeenCalled();
      switcher.press('ArrowDown');
      expect(focuses[1]).toHaveBeenCalledTimes(1);
    });

    it('wraps from the last app to the first and back', () => {
      const { switcher, focuses } = opened();
      switcher.press('ArrowUp');
      expect(focuses[3]).toHaveBeenCalledTimes(1);
      switcher.press('ArrowDown');
      expect(focuses[0]).toHaveBeenCalledTimes(1);
    });

    it('jumps to the first and last app with Home and End', () => {
      const { switcher, focuses } = opened();
      switcher.press('End');
      expect(focuses[3]).toHaveBeenCalledTimes(1);
      switcher.press('Home');
      expect(focuses[0]).toHaveBeenCalledTimes(1);
    });

    it('continues from the app that received focus by Tab or pointer', () => {
      const { switcher, focuses } = opened();
      switcher.rowFocused(2);
      switcher.press('ArrowDown');
      expect(focuses[3]).toHaveBeenCalledTimes(1);
    });

    it('jumps to the app whose name starts with the typed letters', () => {
      vi.useFakeTimers();
      try {
        const { switcher, focuses } = opened();
        switcher.press('c');
        vi.advanceTimersByTime(250);
        expect(focuses[3]).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('starts again from the trigger each time the panel opens', () => {
      const { switcher, focuses } = opened();
      switcher.press('ArrowDown');
      switcher.press('ArrowDown');
      switcher.doToggle();
      switcher.doToggle();
      switcher.press('ArrowDown');
      expect(focuses[0]).toHaveBeenCalledTimes(2);
    });

    it('leaves the keys alone while the panel is closed', () => {
      const { switcher, focuses } = opened();
      switcher.doToggle();
      const event = switcher.press('ArrowDown');
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(focuses.every((focus) => focus.mock.calls.length === 0)).toBe(true);
    });
  });

  describe('glyph and mark color', () => {
    it('uses the explicit product', () => {
      expect(setup().slug(item('custom', { product: 'ferrlens' }))).toBe('ferrlens');
    });

    it('falls back to the id when it is a known product', () => {
      expect(setup().slug(item('ferrvault'))).toBe('ferrvault');
      expect(setup().slug(item('ferrmail'))).toBe('ferrmail');
      expect(setup().slug(item('teams'))).toBe('teams');
      expect(setup().slug(item('admin'))).toBe('admin');
    });

    it('falls back to the org mark for unknown ids', () => {
      expect(setup().slug(item('unknown'))).toBe('ferrlabs');
    });

    it('picks a readable mark color for dark accents', () => {
      const switcher = setup();
      expect(switcher.color(item('a', { accent: '#1e293b' }))).toBe('#ffffff');
      expect(switcher.color(item('a', { accent: '#f59e0b' }))).toBe('#f59e0b');
    });
  });

  describe('rows', () => {
    const row = /<a\s[^>]*#row[\s\S]*?<\/a>/.exec(template)?.[0] ?? '';
    const dialog = /<flr-modal[\s\S]*<\/flr-modal>/.exec(template)?.[0] ?? '';

    it('names the app and leaves the plan out', () => {
      expect(row).toContain('{{ item.label }}');
      expect(row).not.toContain('item.meta');
    });

    it('shows a state the user must notice as text read with the app name', () => {
      const status = /<span[^>]*flr-as__status[\s\S]*?<\/span\s*>/.exec(row)?.[0] ?? '';
      expect(status).toContain('{{ item.statusLabel }}');
      expect(status).toContain(`item.status === 'warning'`);
      expect(status).not.toContain('aria-hidden');
      expect(row).not.toContain('aria-label');
    });

    it('keeps the plan in the customize dialog', () => {
      expect(dialog).toContain('[hint]="item.meta ?? null"');
    });
  });
});
