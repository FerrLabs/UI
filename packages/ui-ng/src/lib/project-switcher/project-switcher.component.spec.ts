import '@angular/compiler';
import { ElementRef, signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { createHarness, setInput } from '../testing/component-harness';
import { ProjectSwitcherComponent, type ProjectSwitcherItem } from './project-switcher.component';
import { DEFAULT_REORDER_LABELS } from './reorder-labels';

class Probe extends ProjectSwitcherComponent {
  get isOpen(): boolean {
    return this.open();
  }
  get queryValue(): string {
    return this.query();
  }
  set queryValue(value: string) {
    this.onQuery(value);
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
  get reorders(): boolean {
    return this.canReorder();
  }
  get pickedId(): string | null {
    return this.picked()?.item.id ?? null;
  }
  get said(): string {
    return this.announcement();
  }
  get hintText(): string {
    return this.hint();
  }
  grip(id: string): void {
    this.onGripClick(this.find(id));
  }
  gripKey(id: string, key: string): KeyboardEvent {
    const event = { key, preventDefault: vi.fn() } as unknown as KeyboardEvent;
    this.onGripKeydown(event, this.find(id));
    return event;
  }
  rowClick(id: string): void {
    this.onRowClick(this.find(id));
  }
  escape(): void {
    this.onEscape();
  }
  cancel(): void {
    this.cancelPickup();
  }
  dragStart(): void {
    this.onDragStart();
  }
  dragDrop(id: string, currentIndex: number): void {
    this.onDragDrop({ item: { data: this.find(id) }, currentIndex } as never);
  }
  sortableAt(index: number): boolean {
    return this.canSortAt(index);
  }
  gripName(id: string): string {
    return this.gripLabel(this.find(id));
  }
  private find(id: string): ProjectSwitcherItem {
    return this.items().find((item) => item.id === id) as ProjectSwitcherItem;
  }
  useGrips(ids: readonly string[]): Record<string, { focus: ReturnType<typeof vi.fn> }> {
    const grips = Object.fromEntries(ids.map((id) => [id, { focus: vi.fn() }]));
    (this as unknown as Record<string, unknown>)['grips'] = () =>
      this.filteredIds.filter((id) => id in grips).map((id) => ({ nativeElement: grips[id] }));
    return grips;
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
  options: {
    contains?: (t: unknown) => boolean;
    shellCollapsed?: boolean;
    width?: number;
    ownerDocument?: { activeElement: unknown; body: unknown };
  } = {},
) {
  const providers: { provide: unknown; useValue: unknown }[] = [
    {
      provide: ElementRef,
      useValue: {
        nativeElement: {
          contains: options.contains ?? (() => false),
          offsetWidth: options.width,
          ownerDocument: options.ownerDocument,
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

    it('stays open on a press or a focus move into a toast', () => {
      const { projects } = setup();
      projects.usePanel(() => false);
      projects.doToggle();
      const inToast = Object.assign(new FakeNode(), {
        closest: (selector: string) => (selector === 'flr-toast-container' ? {} : null),
      });
      projects.documentDown(inToast);
      projects.focusOut(inToast);
      expect(projects.isOpen).toBe(true);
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

  describe('reordering', () => {
    const accounts: ProjectSwitcherItem[] = [
      { id: 'all', label: 'All accounts', pinned: true },
      { id: 'w', label: 'Work' },
      { id: 'p', label: 'Personal' },
      { id: 'b', label: 'Billing' },
    ];

    function reorderable() {
      const { projects } = setup({ contains: () => true });
      setInput(projects.items, accounts);
      setInput(projects.reorderable, true);
      const emitted: (readonly string[])[] = [];
      const selected: string[] = [];
      projects.reorder.subscribe((ids) => emitted.push(ids));
      projects.selectItem.subscribe((id) => selected.push(id));
      projects.doToggle();
      return { projects, emitted, selected };
    }

    it('is off unless the host opts in', () => {
      const { projects } = setup();
      expect(projects.reorders).toBe(false);
      setInput(projects.reorderable, true);
      expect(projects.reorders).toBe(true);
    });

    it('is off when fewer than two rows can move', () => {
      const { projects } = reorderable();
      setInput(projects.items, accounts.slice(0, 2));
      expect(projects.reorders).toBe(false);
    });

    it('is off while the search field has text and drops the picked row back', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      projects.gripKey('w', 'ArrowDown');
      projects.queryValue = 'a';
      expect(projects.reorders).toBe(false);
      expect(projects.pickedId).toBeNull();
      expect(projects.filteredIds).toEqual(['all', 'p']);
      projects.queryValue = '';
      expect(projects.filteredIds).toEqual(['all', 'w', 'p', 'b']);
      expect(emitted).toEqual([]);
    });

    it('names the grip after its row', () => {
      const { projects } = reorderable();
      expect(projects.gripName('w')).toBe('Reorder Work');
      setInput(projects.reorderLabels, { ...DEFAULT_REORDER_LABELS, grip: 'Déplacer {label}' });
      expect(projects.gripName('w')).toBe('Déplacer Work');
    });

    it('picks a row up, moves it with the arrow keys and emits only on drop', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      expect(projects.pickedId).toBe('w');
      expect(projects.hintText).toBe('Choose where Work goes');
      expect(projects.said).toBe('Work picked up, position 1 of 3.');

      const event = projects.gripKey('w', 'ArrowDown');
      expect(event.preventDefault).toHaveBeenCalled();
      expect(projects.filteredIds).toEqual(['all', 'p', 'w', 'b']);
      expect(projects.said).toBe('Work, position 2 of 3.');
      expect(emitted).toEqual([]);

      projects.grip('w');
      expect(projects.pickedId).toBeNull();
      expect(projects.said).toBe('Work dropped at position 2 of 3.');
      expect(emitted).toEqual([['p', 'w', 'b']]);
    });

    it('goes to the first and last movable place with Home and End, never past a pinned row', () => {
      const { projects } = reorderable();
      projects.grip('p');
      projects.gripKey('p', 'Home');
      expect(projects.filteredIds).toEqual(['all', 'p', 'w', 'b']);
      projects.gripKey('p', 'ArrowUp');
      expect(projects.filteredIds).toEqual(['all', 'p', 'w', 'b']);
      projects.gripKey('p', 'End');
      expect(projects.filteredIds).toEqual(['all', 'w', 'b', 'p']);
      projects.gripKey('p', 'ArrowDown');
      expect(projects.said).toBe('Personal, position 3 of 3.');
    });

    it('leaves the keys alone on a grip that is not picked up', () => {
      const { projects } = reorderable();
      const idle = projects.gripKey('w', 'ArrowDown');
      expect(idle.preventDefault).not.toHaveBeenCalled();
      projects.grip('w');
      const other = projects.gripKey('p', 'ArrowDown');
      const letter = projects.gripKey('w', 'a');
      expect(other.preventDefault).not.toHaveBeenCalled();
      expect(letter.preventDefault).not.toHaveBeenCalled();
      expect(projects.filteredIds).toEqual(['all', 'w', 'p', 'b']);
    });

    it('does not emit when the row is dropped where it was', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      projects.gripKey('w', 'ArrowDown');
      projects.gripKey('w', 'ArrowUp');
      projects.grip('w');
      expect(emitted).toEqual([]);
      expect(projects.said).toBe('Work dropped at position 1 of 3.');
    });

    it('cancels the pick up on Escape and keeps the panel open', () => {
      const { projects, emitted } = reorderable();
      projects.grip('b');
      projects.gripKey('b', 'Home');
      projects.escape();
      expect(projects.pickedId).toBeNull();
      expect(projects.isOpen).toBe(true);
      expect(projects.filteredIds).toEqual(['all', 'w', 'p', 'b']);
      expect(projects.said).toBe('Move cancelled. Billing is back at position 3.');
      expect(emitted).toEqual([]);
      projects.escape();
      expect(projects.isOpen).toBe(false);
    });

    it('cancels from the hint line button', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      projects.gripKey('w', 'End');
      projects.cancel();
      expect(projects.filteredIds).toEqual(['all', 'w', 'p', 'b']);
      expect(emitted).toEqual([]);
    });

    it('places the picked row on the row that is clicked, without switching', () => {
      const { projects, emitted, selected } = reorderable();
      projects.grip('w');
      projects.rowClick('b');
      expect(emitted).toEqual([['p', 'b', 'w']]);
      expect(selected).toEqual([]);
      expect(projects.isOpen).toBe(true);
      expect(projects.pickedId).toBeNull();
    });

    it('places the picked row from the grip of another row', () => {
      const { projects, emitted } = reorderable();
      projects.grip('b');
      projects.grip('w');
      expect(emitted).toEqual([['b', 'w', 'p']]);
    });

    it('keeps the picked row below a pinned row that is clicked', () => {
      const { projects, emitted } = reorderable();
      projects.grip('b');
      projects.rowClick('all');
      expect(emitted).toEqual([['b', 'w', 'p']]);
    });

    it('still switches on a row click when nothing is picked up', () => {
      const { projects, emitted, selected } = reorderable();
      projects.rowClick('p');
      expect(selected).toEqual(['p']);
      expect(emitted).toEqual([]);
      expect(projects.isOpen).toBe(false);
    });

    it('emits the new order after a drag, from the row index of the drop', () => {
      const { projects, emitted } = reorderable();
      projects.dragStart();
      projects.dragDrop('b', 1);
      expect(emitted).toEqual([['b', 'w', 'p']]);
      expect(projects.said).toBe('Billing dropped at position 1 of 3.');
      expect(projects.isOpen).toBe(true);
    });

    it('does not emit after a drag that ends where it started', () => {
      const { projects, emitted } = reorderable();
      projects.dragStart();
      projects.dragDrop('p', 2);
      expect(emitted).toEqual([]);
    });

    it('lets rows sort over movable rows only', () => {
      const { projects } = reorderable();
      expect(projects.sortableAt(0)).toBe(false);
      expect(projects.sortableAt(1)).toBe(true);
    });

    it('ignores Escape during a drag and ends a pick up when a drag starts', () => {
      const { projects } = reorderable();
      projects.grip('w');
      projects.dragStart();
      expect(projects.pickedId).toBeNull();
      projects.escape();
      expect(projects.isOpen).toBe(true);
      projects.dragDrop('w', 1);
      projects.escape();
      expect(projects.isOpen).toBe(false);
    });

    it('keeps the pick up when the host refreshes the items', () => {
      const { projects } = reorderable();
      projects.grip('w');
      projects.gripKey('w', 'End');
      setInput(projects.items, [...accounts, { id: 'n', label: 'New' }]);
      expect(projects.pickedId).toBe('w');
      expect(projects.filteredIds).toEqual(['all', 'p', 'b', 'w', 'n']);
    });

    it('ends the pick up when the picked row is removed or pinned', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      setInput(
        projects.items,
        accounts.filter((account) => account.id !== 'w'),
      );
      expect(projects.pickedId).toBeNull();
      projects.escape();
      expect(projects.isOpen).toBe(false);
      expect(emitted).toEqual([]);
    });

    describe('focus after a step', () => {
      const body = { name: 'body' };
      const elsewhere = { name: 'next control' };

      function focusable() {
        const ownerDocument: { activeElement: unknown; body: unknown } = {
          activeElement: null,
          body,
        };
        const { projects, harness } = setup({ contains: () => true, ownerDocument });
        setInput(projects.items, accounts);
        setInput(projects.reorderable, true);
        projects.doToggle();
        const grips = projects.useGrips(['w', 'p', 'b']);
        return { projects, harness, grips, ownerDocument };
      }

      it('returns to the grip of the moved row once the list has rendered', () => {
        const { projects, harness, grips, ownerDocument } = focusable();
        ownerDocument.activeElement = grips['w'];
        projects.grip('w');
        projects.gripKey('w', 'ArrowDown');
        ownerDocument.activeElement = body;
        harness.flush();
        expect(grips['w'].focus).toHaveBeenCalledWith({ preventScroll: true });
        expect(grips['p'].focus).not.toHaveBeenCalled();
      });

      it('leaves focus alone when the user tabbed away before the list rendered', () => {
        const { projects, harness, grips, ownerDocument } = focusable();
        ownerDocument.activeElement = grips['w'];
        projects.grip('w');
        harness.flush();
        grips['w'].focus.mockClear();
        projects.gripKey('w', 'ArrowDown');
        ownerDocument.activeElement = elsewhere;
        harness.flush();
        expect(grips['w'].focus).not.toHaveBeenCalled();
      });

      it('moves focus from the clicked row to the grip of the placed row', () => {
        const { projects, harness, grips, ownerDocument } = focusable();
        projects.grip('w');
        harness.flush();
        grips['w'].focus.mockClear();
        ownerDocument.activeElement = elsewhere;
        projects.rowClick('b');
        harness.flush();
        expect(grips['w'].focus).toHaveBeenCalledTimes(1);
      });

      function dropped() {
        const context = focusable();
        const { projects, harness, grips, ownerDocument } = context;
        projects.dragDrop('b', 1);
        setInput(projects.items, [accounts[0], accounts[3], accounts[1], accounts[2]]);
        harness.flush();
        ownerDocument.activeElement = grips['b'];
        Object.values(grips).forEach((grip) => grip.focus.mockClear());
        return context;
      }

      it('returns to the grip of the moved row when the host rolls the order back', () => {
        const { projects, harness, grips, ownerDocument } = dropped();
        setInput(projects.items, accounts);
        ownerDocument.activeElement = body;
        harness.flush();
        expect(grips['b'].focus).toHaveBeenCalledTimes(1);
        expect(grips['w'].focus).not.toHaveBeenCalled();
      });

      it('does not take focus on a rollback when the user is on another control', () => {
        const { projects, harness, grips, ownerDocument } = dropped();
        ownerDocument.activeElement = elsewhere;
        setInput(projects.items, accounts);
        harness.flush();
        expect(grips['b'].focus).not.toHaveBeenCalled();
      });

      it('does not refocus when the host refreshes the items in the same order', () => {
        const { projects, harness, grips, ownerDocument } = dropped();
        ownerDocument.activeElement = body;
        setInput(
          projects.items,
          [accounts[0], accounts[3], accounts[1], accounts[2]].map((item) => ({ ...item })),
        );
        harness.flush();
        expect(grips['b'].focus).not.toHaveBeenCalled();
      });

      it('does not refocus on a rollback after the panel closed', () => {
        const { projects, harness, grips, ownerDocument } = dropped();
        projects.doClose();
        ownerDocument.activeElement = body;
        setInput(projects.items, accounts);
        harness.flush();
        expect(grips['b'].focus).not.toHaveBeenCalled();
      });

      it('returns to the grip after Cancel removed the focused button', () => {
        const { projects, harness, grips, ownerDocument } = focusable();
        projects.grip('p');
        harness.flush();
        grips['p'].focus.mockClear();
        ownerDocument.activeElement = elsewhere;
        projects.cancel();
        ownerDocument.activeElement = body;
        harness.flush();
        expect(grips['p'].focus).toHaveBeenCalledTimes(1);
      });
    });

    it('forgets the pick up when the panel closes', () => {
      const { projects, emitted } = reorderable();
      projects.grip('w');
      projects.gripKey('w', 'End');
      projects.doClose();
      projects.doToggle();
      expect(projects.pickedId).toBeNull();
      expect(projects.filteredIds).toEqual(['all', 'w', 'p', 'b']);
      expect(emitted).toEqual([]);
    });
  });
});
