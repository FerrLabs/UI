import '@angular/compiler';
import { ElementRef, signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { createHarness, setInput } from '../testing/component-harness';
import { ProjectSwitcherComponent, type ProjectSwitcherItem } from './project-switcher.component';

class Probe extends ProjectSwitcherComponent {
  get isOpen(): boolean {
    return this.open();
  }
  get queryValue(): string {
    return this.query();
  }
  set queryValue(value: string) {
    this.query.set(value);
  }
  get highlighted(): number {
    return this.highlight();
  }
  get filteredIds(): string[] {
    return this.filtered().map((i) => i.id);
  }
  get icon(): string {
    return this.displayedIcon();
  }
  get label(): string {
    return this.displayedLabel();
  }
  get meta(): string {
    return this.displayedMeta();
  }
  get isCompact(): boolean {
    return this.compact();
  }
  get letter(): string {
    return this.monogram();
  }
  trusted(markup: string | undefined): boolean {
    return this.isIcon(markup);
  }
  doToggle(): void {
    this.toggle();
  }
  doClose(): void {
    this.close();
  }
  doSelect(item: ProjectSwitcherItem): void {
    this.onSelect(item);
  }
  doCreate(): void {
    this.onCreate();
  }
  doViewAll(): void {
    this.onViewAll();
  }
  key(key: string): KeyboardEvent {
    const event = { key, preventDefault: vi.fn() } as unknown as KeyboardEvent;
    this.onInputKey(event);
    return event;
  }
  focusOut(next: unknown): void {
    this.onFocusOut({ relatedTarget: next } as unknown as FocusEvent);
  }
  documentDown(target: unknown): void {
    this.onDocumentDown({ target } as unknown as MouseEvent);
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
  useRows(count: number): { scrollIntoView: ReturnType<typeof vi.fn> }[] {
    const rows = Array.from({ length: count }, () => ({ scrollIntoView: vi.fn() }));
    (this as unknown as Record<string, unknown>)['rows'] = () =>
      rows.map((nativeElement) => ({ nativeElement }));
    return rows;
  }
  replaceSearchInput(focus: () => void): void {
    (this as unknown as Record<string, unknown>)['searchInput'] = () => ({
      nativeElement: { focus },
    });
  }
}

const items: ProjectSwitcherItem[] = [
  { id: 'a', label: 'Alpha', searchTerms: 'first' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma', searchTerms: 'ALPHA-ish' },
];

function setup(
  options: { contains?: (t: unknown) => boolean; shellCollapsed?: boolean; width?: number } = {},
) {
  const providers: { provide: unknown; useValue: unknown }[] = [
    {
      provide: ElementRef,
      useValue: {
        nativeElement: { contains: options.contains ?? (() => false), offsetWidth: options.width },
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
  const projects = harness.create(() => new Probe());
  setInput(projects.items, items);
  return { projects, harness };
}

class FakeNode {}

describe('ProjectSwitcherComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('Node', FakeNode);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('search', () => {
    it('matches the meta text', () => {
      const { projects } = setup();
      setInput(projects.items, [{ id: 'a', label: 'Alpha', meta: 'work@example.com' }, items[1]]);
      projects.queryValue = 'example';
      expect(projects.filteredIds).toEqual(['a']);
    });
  });

  describe('focus leaving the component', () => {
    it('ignores focus changes while closed', () => {
      const { projects } = setup({ contains: () => false });
      projects.focusOut(new FakeNode());
      expect(projects.isOpen).toBe(false);
    });

    it('closes when focus lands outside the host', () => {
      const { projects } = setup({ contains: () => false });
      projects.doToggle();
      projects.focusOut(new FakeNode());
      expect(projects.isOpen).toBe(false);
    });

    it('stays open when focus stays inside the host', () => {
      const { projects } = setup({ contains: () => true });
      projects.doToggle();
      projects.focusOut(new FakeNode());
      expect(projects.isOpen).toBe(true);
    });

    it('stays open when there is no related target', () => {
      const { projects } = setup({ contains: () => false });
      projects.doToggle();
      projects.focusOut(null);
      expect(projects.isOpen).toBe(true);
    });
  });

  describe('keeping the highlight visible', () => {
    function withRows(count: number) {
      const { projects } = setup();
      return { projects, rows: projects.useRows(count) };
    }

    it('scrolls the highlighted row into view on arrow keys', () => {
      const { projects, rows } = withRows(3);
      projects.key('ArrowDown');
      expect(rows[1].scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
      projects.key('ArrowUp');
      expect(rows[0].scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    });

    it('jumps to the last and first row with End and Home', () => {
      const { projects, rows } = withRows(3);
      projects.key('End');
      expect(projects.highlighted).toBe(2);
      expect(rows[2].scrollIntoView).toHaveBeenCalled();
      projects.key('Home');
      expect(projects.highlighted).toBe(0);
    });

    it('leaves Home and End to the text field while a query is typed', () => {
      const { projects } = withRows(3);
      projects.queryValue = 'a';
      const event = projects.key('End');
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('still jumps when the query is only spaces, since the whole list is shown', () => {
      const { projects, rows } = withRows(3);
      projects.queryValue = '  ';
      const event = projects.key('End');
      expect(event.preventDefault).toHaveBeenCalled();
      expect(rows[2].scrollIntoView).toHaveBeenCalled();
    });

    it('does nothing when the list has no rows', () => {
      const { projects } = withRows(0);
      expect(() => projects.key('ArrowDown')).not.toThrow();
    });
  });

  describe('overlay panel', () => {
    it('keeps the panel open when focus moves into it', () => {
      const { projects } = setup();
      projects.usePanel(() => true);
      projects.doToggle();
      projects.focusOut(new FakeNode());
      expect(projects.isOpen).toBe(true);
    });

    it('closes when focus moves outside both the host and the panel', () => {
      const { projects } = setup();
      projects.usePanel(() => false);
      projects.doToggle();
      projects.focusOut(new FakeNode());
      expect(projects.isOpen).toBe(false);
    });

    it('ignores a press inside the panel', () => {
      const { projects } = setup();
      projects.usePanel(() => true);
      projects.doToggle();
      projects.documentDown(new FakeNode());
      expect(projects.isOpen).toBe(true);
    });

    it('opens below the trigger as wide as the brand cell', () => {
      const { projects } = setup({ width: 256 });
      setInput(projects.variant, 'brand');
      projects.doToggle();
      expect(projects.panelWidthPx).toBe(256);
      expect(projects.panelPositions).toEqual([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetX: 0 },
      ]);
    });

    it('insets the card panel by 12px on each side', () => {
      const { projects } = setup({ width: 300 });
      projects.doToggle();
      expect(projects.panelWidthPx).toBe(276);
      expect(projects.panelPositions[0].offsetX).toBe(12);
    });

    it('opens beside the rail when compact', () => {
      const { projects } = setup({ shellCollapsed: true, width: 64 });
      setInput(projects.variant, 'brand');
      projects.doToggle();
      expect(projects.panelWidthPx).toBe(280);
      expect(projects.panelPositions).toEqual([
        { originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top' },
      ]);
    });
  });

  describe('displayed trigger', () => {
    it('uses the current project', () => {
      const { projects } = setup();
      setInput(projects.current, { id: 'x', label: 'Current', icon: 'C!', meta: 'm' });
      setInput(projects.placeholder, { label: 'Placeholder', icon: 'P', meta: 'pm' });
      expect([projects.label, projects.icon, projects.meta]).toEqual(['Current', 'C!', 'm']);
    });

    it('falls back to the placeholder field by field', () => {
      const { projects } = setup();
      setInput(projects.current, { id: 'x', label: 'Current' });
      setInput(projects.placeholder, { label: 'Placeholder', icon: 'P', meta: 'pm' });
      expect([projects.label, projects.icon, projects.meta]).toEqual(['Current', 'P', 'pm']);
    });

    it('uses a generic label and empty icon and meta without any source', () => {
      const { projects } = setup();
      expect([projects.label, projects.icon, projects.meta]).toEqual(['All items', '', '']);
    });

    it('uses the placeholder when nothing is current', () => {
      const { projects } = setup();
      setInput(projects.placeholder, { label: 'Everything' });
      expect(projects.label).toBe('Everything');
    });
  });

  describe('monogram', () => {
    it.each([
      ['alpha', 'A'],
      ['  beta', 'B'],
      ['école', 'É'],
      ['😀 smile', '😀'],
      ['', ''],
    ])('derives the first letter of %j', (label, expected) => {
      const { projects } = setup();
      setInput(projects.current, { id: 'x', label });
      expect(projects.letter).toBe(expected);
    });
  });

  describe('compact', () => {
    it('is compact only for the brand variant inside a collapsed shell', () => {
      const { projects } = setup({ shellCollapsed: true });
      expect(projects.isCompact).toBe(false);
      setInput(projects.variant, 'brand');
      expect(projects.isCompact).toBe(true);
    });

    it('is not compact when the shell is expanded or absent', () => {
      const withShell = setup({ shellCollapsed: false }).projects;
      setInput(withShell.variant, 'brand');
      expect(withShell.isCompact).toBe(false);
      const withoutShell = setup().projects;
      setInput(withoutShell.variant, 'brand');
      expect(withoutShell.isCompact).toBe(false);
    });
  });

  describe('trusted icon', () => {
    it('trusts svg markup', () => {
      const { projects } = setup();
      const svg = '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>';
      expect(projects.trusted(svg)).toBe(true);
    });

    it.each([undefined, '', '⚙', '<svg onload="x()"></svg>', '<img src=x>'])(
      'keeps %j as text',
      (markup) => {
        expect(setup().projects.trusted(markup)).toBe(false);
      },
    );
  });

  describe('filtering', () => {
    it('returns all items for a blank query', () => {
      const { projects } = setup();
      projects.queryValue = '  ';
      expect(projects.filteredIds).toEqual(['a', 'b', 'c']);
    });

    it('matches label and search terms case insensitively', () => {
      const { projects } = setup();
      projects.queryValue = ' ALPHA';
      expect(projects.filteredIds).toEqual(['a', 'c']);
      projects.queryValue = 'FIRST';
      expect(projects.filteredIds).toEqual(['a']);
    });

    it('matches nothing for an unknown query', () => {
      const { projects } = setup();
      projects.queryValue = 'zzz';
      expect(projects.filteredIds).toEqual([]);
    });
  });

  describe('open state and outputs', () => {
    it('toggles, and close clears the query', () => {
      const { projects } = setup();
      projects.doToggle();
      projects.queryValue = 'be';
      expect(projects.isOpen).toBe(true);
      projects.doClose();
      expect(projects.isOpen).toBe(false);
      expect(projects.queryValue).toBe('');
    });

    it('emits the selected id then closes', () => {
      const { projects } = setup();
      const ids: string[] = [];
      projects.selectItem.subscribe((id) => ids.push(id));
      projects.doToggle();
      projects.doSelect(items[2]);
      expect(ids).toEqual(['c']);
      expect(projects.isOpen).toBe(false);
    });

    it('emits create then closes', () => {
      const { projects } = setup();
      const created = vi.fn();
      projects.create.subscribe(created);
      projects.doToggle();
      projects.doCreate();
      expect(created).toHaveBeenCalledOnce();
      expect(projects.isOpen).toBe(false);
    });

    it('emits viewAll then closes', () => {
      const { projects } = setup();
      const viewAll = vi.fn();
      projects.viewAll.subscribe(viewAll);
      projects.doToggle();
      projects.doViewAll();
      expect(viewAll).toHaveBeenCalledOnce();
      expect(projects.isOpen).toBe(false);
    });
  });

  describe('effects', () => {
    it('resets the highlight when the query or open state changes', () => {
      const { projects, harness } = setup();
      projects.doToggle();
      harness.flush();
      projects.key('ArrowDown');
      expect(projects.highlighted).toBe(1);
      projects.queryValue = 'a';
      harness.flush();
      expect(projects.highlighted).toBe(0);
    });

    it('focuses the search input after opening', () => {
      const { projects, harness } = setup();
      const focus = vi.fn();
      projects.replaceSearchInput(focus);
      harness.flush();
      vi.runAllTimers();
      expect(focus).not.toHaveBeenCalled();
      projects.doToggle();
      harness.flush();
      expect(focus).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(focus).toHaveBeenCalledOnce();
    });

    it('leaves the search input alone on a touch device, so no keyboard opens', () => {
      const { projects, harness } = setup();
      const focus = vi.fn();
      projects.replaceSearchInput(focus);
      const host = (projects as unknown as { hostEl: { nativeElement: Record<string, unknown> } })
        .hostEl.nativeElement;
      const matchMedia = vi.fn(() => ({ matches: true }));
      host['ownerDocument'] = { defaultView: { matchMedia } };
      projects.doToggle();
      harness.flush();
      vi.runAllTimers();
      expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)');
      expect(focus).not.toHaveBeenCalled();
    });
  });

  describe('keyboard', () => {
    it('clamps the highlight within the filtered list', () => {
      const { projects } = setup();
      for (let i = 0; i < 5; i++) projects.key('ArrowDown');
      expect(projects.highlighted).toBe(2);
      for (let i = 0; i < 5; i++) projects.key('ArrowUp');
      expect(projects.highlighted).toBe(0);
    });

    it('keeps the highlight at zero for an empty list', () => {
      const { projects } = setup();
      projects.queryValue = 'zzz';
      projects.key('ArrowDown');
      expect(projects.highlighted).toBe(0);
    });

    it('selects the highlighted item on Enter', () => {
      const { projects } = setup();
      const ids: string[] = [];
      projects.selectItem.subscribe((id) => ids.push(id));
      projects.key('ArrowDown');
      const event = projects.key('Enter');
      expect(ids).toEqual(['b']);
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('does nothing on Enter when nothing matches', () => {
      const { projects } = setup();
      const ids: string[] = [];
      projects.selectItem.subscribe((id) => ids.push(id));
      projects.queryValue = 'zzz';
      projects.key('Enter');
      expect(ids).toEqual([]);
    });

    it('ignores unrelated keys', () => {
      const { projects } = setup();
      expect(projects.key('x').preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('outside click', () => {
    it('closes when the target is outside', () => {
      const { projects } = setup({ contains: () => false });
      projects.doToggle();
      projects.documentDown({});
      expect(projects.isOpen).toBe(false);
    });

    it('stays open when the target is inside', () => {
      const { projects } = setup({ contains: () => true });
      projects.doToggle();
      projects.documentDown({});
      expect(projects.isOpen).toBe(true);
    });

    it('ignores the event while closed', () => {
      const contains = vi.fn(() => false);
      const { projects } = setup({ contains });
      projects.queryValue = 'keep';
      projects.documentDown({});
      expect(contains).not.toHaveBeenCalled();
      expect(projects.queryValue).toBe('keep');
    });
  });
});
