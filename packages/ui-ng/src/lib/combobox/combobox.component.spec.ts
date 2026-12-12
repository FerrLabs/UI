import '@angular/compiler';
import type { Signal, WritableSignal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { ComboboxComponent } from './combobox.component';
import type { ComboboxOption } from './combobox.model';

interface Internals {
  query: WritableSignal<string>;
  open: Signal<boolean>;
  quiet: Signal<boolean>;
  disabled: Signal<boolean>;
  visible: Signal<readonly ComboboxOption[]>;
  active: Signal<number>;
  summary: Signal<string>;
  selectedLabel: Signal<string | null>;
  triggerLabel: Signal<string>;
  activeOptionId: Signal<string | null>;
  empty: Signal<string | null>;
  emptyMessage: Signal<string | null>;
  busy: Signal<boolean>;
  rows: Signal<readonly ComboboxOption[]>;
  stale: Signal<boolean>;
  dimmed: Signal<boolean>;
  hasAction: Signal<boolean>;
  statusText: Signal<string>;
  heldHeight: Signal<number | null>;
  panelTokens: Signal<Record<string, string>>;
  loading: WritableSignal<boolean>;
  onActionKeydown(event: KeyboardEvent): void;
  showLoadMore: Signal<boolean>;
  options: WritableSignal<readonly ComboboxOption[]>;
  hasMore: WritableSignal<boolean>;
  loadingMore: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
  onListScroll(event: Event): void;
  onLoadMoreClick(): void;
  onRetryClick(): void;
  isSelected(option: ComboboxOption): boolean;
  optionId(index: number): string;
  onQuery(event: Event): void;
  toggleOpen(): void;
  onTriggerKeydown(event: KeyboardEvent): void;
  onSearchKeydown(event: KeyboardEvent): void;
  onListClick(event: MouseEvent): void;
  onOutsideClick(event: MouseEvent): void;
  onFocusOut(event: FocusEvent): void;
  close(restoreFocus: boolean): void;
}

const OPTIONS: readonly ComboboxOption[] = [
  { value: 'wf-1', label: 'Nightly build', hint: 'Workflow' },
  { value: 'wf-2', label: 'Release train' },
  { value: 'ag-1', label: 'Triage agent', hint: 'Agent' },
];

function keyEvent(key: string, shiftKey = false) {
  return {
    key,
    shiftKey,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as KeyboardEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
    stopPropagation: ReturnType<typeof vi.fn>;
  };
}

function typed(value: string): Event {
  return { target: { value } } as unknown as Event;
}

function rowClick(index: number): MouseEvent {
  return {
    target: { closest: () => ({ dataset: { index: String(index) } }) },
  } as unknown as MouseEvent;
}

function focusable() {
  const focus = vi.fn();
  return { ref: () => ({ nativeElement: { focus } }), focus };
}

function setup(inputs: Record<string, unknown> = {}, host: Partial<HTMLElement> = {}) {
  const component = createComponent(
    ComboboxComponent,
    { options: OPTIONS, ariaLabel: 'Workflow', ...inputs },
    { host },
  );
  const change = vi.fn();
  const touched = vi.fn();
  const search = vi.fn();
  component.registerOnChange(change);
  component.registerOnTouched(touched);
  component.searchChange.subscribe(search);
  const loadMore = vi.fn();
  const retry = vi.fn();
  component.loadMore.subscribe(loadMore);
  component.retry.subscribe(retry);
  return {
    component,
    internals: component as unknown as Internals,
    change,
    touched,
    search,
    loadMore,
    retry,
  };
}

const LINKED: readonly ComboboxOption[] = [
  {
    value: 'api',
    label: 'Backend API',
    hint: 'ferr_api',
    disabled: true,
    disabledReason: 'Linked to Mobile',
  },
  { value: 'web', label: 'Web app', hint: 'ferr_web' },
  { value: 'docs', label: 'Docs', disabled: true },
];

const PAGE_TWO: readonly ComboboxOption[] = [
  { value: 'wf-3', label: 'Canary' },
  { value: 'wf-4', label: 'Rollback' },
];

function scrolled(scrollTop: number): Event {
  return { target: { scrollTop, clientHeight: 260, scrollHeight: 1000 } } as unknown as Event;
}

function paged(inputs: Record<string, unknown> = {}) {
  return setup({ hasMore: true, loadingMore: false, loading: false, error: null, ...inputs });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('getComputedStyle', () => ({ color: 'red', getPropertyValue: () => '' }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ComboboxComponent selection', () => {
  it('shows the placeholder until a value is written', () => {
    const { component, internals } = setup({ placeholder: 'Choose' });
    expect(internals.summary()).toBe('Choose');
    component.writeValue('wf-2');
    expect(internals.summary()).toBe('Release train');
    component.writeValue(null);
    expect(internals.summary()).toBe('Choose');
  });

  it('falls back to the raw value when the option is unknown', () => {
    const { component, internals } = setup();
    component.writeValue('missing');
    expect(internals.selectedLabel()).toBe('missing');
  });

  it('names the trigger after its aria label and the current summary', () => {
    const { component, internals } = setup({ placeholder: 'Choose' });
    expect(internals.triggerLabel()).toBe('Workflow: Choose');
    component.writeValue('wf-1');
    expect(internals.triggerLabel()).toBe('Workflow: Nightly build');
  });

  it('keeps the picked label when the option list no longer contains the value', () => {
    const { internals, component } = setup();
    internals.toggleOpen();
    internals.onListClick(rowClick(2));
    const options = (component as unknown as { options: WritableSignal<readonly ComboboxOption[]> })
      .options;
    options.set([]);
    expect(internals.selectedLabel()).toBe('Triage agent');
  });

  it('clicking a row selects it, reports the value, marks touched and closes', () => {
    const { internals, change, touched } = setup();
    internals.toggleOpen();
    internals.onListClick(rowClick(1));
    expect(change).toHaveBeenCalledWith('wf-2');
    expect(touched).toHaveBeenCalledTimes(1);
    expect(internals.open()).toBe(false);
    expect(internals.isSelected(OPTIONS[1])).toBe(true);
    expect(internals.isSelected(OPTIONS[0])).toBe(false);
  });

  it('ignores clicks that miss a row or point past the list', () => {
    const { internals, change } = setup();
    internals.onListClick({ target: { closest: () => null } } as unknown as MouseEvent);
    internals.onListClick(rowClick(7));
    expect(change).not.toHaveBeenCalled();
  });

  it('does not select while disabled', () => {
    const { component, internals, change } = setup();
    component.setDisabledState(true);
    internals.onListClick(rowClick(0));
    expect(change).not.toHaveBeenCalled();
    expect(internals.disabled()).toBe(true);
  });
});

describe('ComboboxComponent filtering and search', () => {
  it('filters locally by label and hint', () => {
    const { internals } = setup();
    internals.query.set('agent');
    expect(internals.visible().map((o) => o.value)).toEqual(['ag-1']);
    internals.query.set('workflow');
    expect(internals.visible().map((o) => o.value)).toEqual(['wf-1']);
  });

  it('leaves options untouched when localFilter is off', () => {
    const { internals } = setup({ localFilter: false });
    internals.query.set('zzz');
    expect(internals.visible()).toBe(OPTIONS);
  });

  it('debounces searchChange and only emits the latest query', () => {
    const { internals, search } = setup();
    internals.onQuery(typed('r'));
    vi.advanceTimersByTime(200);
    internals.onQuery(typed('re'));
    vi.advanceTimersByTime(249);
    expect(search).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('re');
  });

  it('closing with a pending query emits an empty search immediately and drops the timer', () => {
    const { internals, search } = setup();
    internals.toggleOpen();
    internals.onQuery(typed('re'));
    internals.close(false);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('');
    vi.advanceTimersByTime(1000);
    expect(search).toHaveBeenCalledTimes(1);
    expect(internals.query()).toBe('');
  });

  it('closing with no query does not emit a search', () => {
    const { internals, search } = setup();
    internals.toggleOpen();
    internals.toggleOpen();
    expect(search).not.toHaveBeenCalled();
  });

  it('reports the empty state and its message', () => {
    const { internals } = setup({
      options: [],
      loadingText: 'Wait',
      emptyText: 'None',
      noMatchText: 'No hit',
    });
    expect(internals.empty()).toBe('empty');
    expect(internals.emptyMessage()).toBe('None');
    internals.query.set('x');
    expect(internals.empty()).toBe('no-match');
    expect(internals.emptyMessage()).toBe('No hit');
    const loading = setup({ options: [], loading: true, loadingText: 'Wait' });
    expect(loading.internals.emptyMessage()).toBe('Wait');
    expect(setup().internals.emptyMessage()).toBeNull();
  });
});

describe('ComboboxComponent keyboard', () => {
  it('arrows on the trigger open the panel; other keys do not', () => {
    const { internals } = setup();
    const other = keyEvent('x');
    internals.onTriggerKeydown(other);
    expect(internals.open()).toBe(false);
    expect(other.preventDefault).not.toHaveBeenCalled();
    const down = keyEvent('ArrowDown');
    internals.onTriggerKeydown(down);
    expect(internals.open()).toBe(true);
    expect(down.preventDefault).toHaveBeenCalled();
  });

  it('opens on the selected row', () => {
    const { component, internals } = setup();
    component.writeValue('ag-1');
    internals.toggleOpen();
    expect(internals.active()).toBe(2);
    expect(internals.activeOptionId()).toBe(internals.optionId(2));
  });

  it('navigates with arrows clamped to the list and selects with Enter', () => {
    const { internals, change } = setup();
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowUp'));
    expect(internals.active()).toBe(0);
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(internals.active()).toBe(2);
    internals.onSearchKeydown(keyEvent('Enter'));
    expect(change).toHaveBeenCalledWith('ag-1');
  });

  it('Enter with no rows selects nothing', () => {
    const { internals, change } = setup();
    internals.toggleOpen();
    internals.query.set('zzz');
    internals.onSearchKeydown(keyEvent('Enter'));
    expect(change).not.toHaveBeenCalled();
    expect(internals.open()).toBe(true);
  });

  it('Escape closes and stops propagation; unrelated keys pass through', () => {
    const { internals } = setup();
    internals.toggleOpen();
    const plain = keyEvent('a');
    internals.onSearchKeydown(plain);
    expect(plain.preventDefault).not.toHaveBeenCalled();
    const escape = keyEvent('Escape');
    internals.onSearchKeydown(escape);
    expect(escape.stopPropagation).toHaveBeenCalled();
    expect(internals.open()).toBe(false);
  });

  it('typing resets the cursor to the first match', () => {
    const { internals } = setup();
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onQuery(typed('a'));
    expect(internals.active()).toBe(0);
  });
});

describe('ComboboxComponent panel lifecycle', () => {
  it('does not open while disabled and disabling closes an open panel', () => {
    const { component, internals } = setup();
    component.setDisabledState(true);
    internals.toggleOpen();
    expect(internals.open()).toBe(false);
    component.setDisabledState(false);
    internals.toggleOpen();
    expect(internals.open()).toBe(true);
    component.setDisabledState(true);
    expect(internals.open()).toBe(false);
  });

  it('outside click and focus leaving both close; focus staying put does not', () => {
    const { internals } = setup();
    internals.toggleOpen();
    internals.onFocusOut({ relatedTarget: null } as unknown as FocusEvent);
    expect(internals.open()).toBe(true);
    internals.onOutsideClick({ target: {} } as unknown as MouseEvent);
    expect(internals.open()).toBe(false);
    internals.toggleOpen();
    internals.onFocusOut({ relatedTarget: {} } as unknown as FocusEvent);
    expect(internals.open()).toBe(false);
  });

  it('close marks touched once and only while open', () => {
    const { internals, touched } = setup();
    internals.close(false);
    expect(touched).not.toHaveBeenCalled();
    internals.toggleOpen();
    internals.close(false);
    internals.close(false);
    expect(touched).toHaveBeenCalledTimes(1);
  });
});

describe('ComboboxComponent disabled options', () => {
  it('a click on a disabled option selects nothing and leaves the panel open', () => {
    const { internals, change } = setup({ options: LINKED });
    internals.toggleOpen();
    internals.onListClick(rowClick(0));
    expect(change).not.toHaveBeenCalled();
    expect(internals.open()).toBe(true);
    expect(internals.isSelected(LINKED[0])).toBe(false);
  });

  it('opens on the first option that can be chosen', () => {
    const { internals } = setup({ options: LINKED });
    internals.toggleOpen();
    expect(internals.active()).toBe(1);
  });

  it('arrows still reach a disabled option so its reason is read, and Enter does nothing there', () => {
    const { internals, change } = setup({ options: LINKED });
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowUp'));
    expect(internals.active()).toBe(0);
    expect(internals.activeOptionId()).toBe(internals.optionId(0));
    internals.onSearchKeydown(keyEvent('Enter'));
    expect(change).not.toHaveBeenCalled();
    expect(internals.open()).toBe(true);
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('Enter'));
    expect(change).toHaveBeenCalledWith('web');
  });

  it('typing moves the cursor to the first match that can be chosen', () => {
    const { internals } = setup({ options: LINKED });
    internals.toggleOpen();
    internals.onQuery(typed('ferr'));
    expect(internals.visible().map((o) => o.value)).toEqual(['api', 'web']);
    expect(internals.active()).toBe(1);
  });

  it('still shows the label of a written value whose option is disabled', () => {
    const { component, internals } = setup({ options: LINKED });
    component.writeValue('api');
    expect(internals.summary()).toBe('Backend API');
    internals.toggleOpen();
    expect(internals.active()).toBe(0);
  });
});

describe('ComboboxComponent paging', () => {
  it('asks for the next page when the list is scrolled near its end, once per page', () => {
    const { internals, loadMore } = paged();
    internals.onListScroll(scrolled(100));
    expect(loadMore).not.toHaveBeenCalled();
    internals.onListScroll(scrolled(700));
    internals.onListScroll(scrolled(740));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });

  it('appended options keep the cursor and the earlier rows, and allow the next request', () => {
    const { internals, loadMore } = paged();
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(internals.active()).toBe(2);
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(internals.active()).toBe(2);

    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    expect(internals.visible().map((o) => o.value)).toEqual([
      'wf-1',
      'wf-2',
      'ag-1',
      'wf-3',
      'wf-4',
    ]);
    expect(internals.active()).toBe(2);
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(internals.active()).toBe(3);
    expect(loadMore).toHaveBeenCalledTimes(1);
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(loadMore).toHaveBeenCalledTimes(2);
  });

  it('a failed page that leaves the options unchanged can be requested again', () => {
    const { internals, loadMore } = paged();
    internals.onLoadMoreClick();
    internals.loadingMore.set(true);
    internals.onLoadMoreClick();
    expect(loadMore).toHaveBeenCalledTimes(1);
    internals.loadingMore.set(false);
    internals.onLoadMoreClick();
    expect(loadMore).toHaveBeenCalledTimes(2);
  });

  it('does not ask without more pages, while loading, or while an error is shown', () => {
    for (const inputs of [
      { hasMore: false },
      { loading: true },
      { loadingMore: true },
      { error: 'Could not load projects.' },
    ]) {
      const { internals, loadMore } = paged(inputs);
      internals.onLoadMoreClick();
      internals.onListScroll(scrolled(740));
      expect(loadMore).not.toHaveBeenCalled();
    }
  });

  it('offers the load more action only when it would do something', () => {
    expect(paged().internals.showLoadMore()).toBe(true);
    expect(paged({ hasMore: false }).internals.showLoadMore()).toBe(false);
    expect(paged({ loadingMore: true }).internals.showLoadMore()).toBe(false);
    expect(paged({ error: 'Nope' }).internals.showLoadMore()).toBe(false);
    expect(paged({ options: [] }).internals.showLoadMore()).toBe(false);
  });

  it('marks the list busy while a page loads', () => {
    expect(paged().internals.busy()).toBe(false);
    expect(paged({ loadingMore: true }).internals.busy()).toBe(true);
    expect(paged({ loading: true }).internals.busy()).toBe(true);
  });
});

describe('ComboboxComponent paging status', () => {
  it('says a page is loading, then how many results are loaded, then that there are no more', () => {
    const { component, internals } = paged();
    internals.toggleOpen();
    flushEffects(component);
    expect(internals.statusText()).toBe('');

    internals.onLoadMoreClick();
    internals.loadingMore.set(true);
    flushEffects(component);
    expect(internals.statusText()).toBe('Loading more…');

    internals.loadingMore.set(false);
    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    flushEffects(component);
    expect(internals.statusText()).toBe('5 results loaded.');

    internals.onLoadMoreClick();
    internals.loadingMore.set(true);
    flushEffects(component);
    internals.loadingMore.set(false);
    internals.options.set([...OPTIONS, ...PAGE_TWO, { value: 'wf-5', label: 'Hotfix' }]);
    internals.hasMore.set(false);
    flushEffects(component);
    expect(internals.statusText()).toBe('6 results loaded. No more results.');
  });

  it('reports a page for a consumer that never sets loadingMore', () => {
    const { component, internals } = paged();
    flushEffects(component);
    internals.onLoadMoreClick();
    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    flushEffects(component);
    expect(internals.statusText()).toBe('5 results loaded.');
  });

  it('uses the texts it is given', () => {
    const { component, internals } = paged({
      loadedText: (count: number) => `${count} projects loaded`,
      noMoreText: 'End of the list',
    });
    flushEffects(component);
    internals.onLoadMoreClick();
    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    internals.hasMore.set(false);
    flushEffects(component);
    expect(internals.statusText()).toBe('5 projects loaded End of the list');
  });

  it('stays quiet when options change without a page being asked for', () => {
    const { component, internals } = paged();
    flushEffects(component);
    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    flushEffects(component);
    expect(internals.statusText()).toBe('');
  });

  it('leaves a failed page to the alert and forgets the status on a new search', () => {
    const { component, internals } = paged();
    flushEffects(component);
    internals.onLoadMoreClick();
    internals.loadingMore.set(true);
    flushEffects(component);
    internals.loadingMore.set(false);
    internals.error.set('Could not load projects.');
    flushEffects(component);
    expect(internals.statusText()).toBe('');

    internals.error.set(null);
    internals.onLoadMoreClick();
    internals.options.set([...OPTIONS, ...PAGE_TWO]);
    flushEffects(component);
    expect(internals.statusText()).toBe('5 results loaded.');
    internals.onQuery(typed('n'));
    expect(internals.statusText()).toBe('');
  });

  it('announces the empty message through the same region', () => {
    const { internals } = setup({ options: [], loading: true });
    expect(internals.statusText()).toBe('Loading…');
    internals.loading.set(false);
    expect(internals.statusText()).toBe('Nothing to choose from.');
  });
});

describe('ComboboxComponent rows while a search loads', () => {
  it('keeps the previous rows, dimmed, when the options are emptied during a load', () => {
    const { internals } = setup({ localFilter: false, loading: false });
    internals.toggleOpen();
    expect(internals.rows()).toEqual(OPTIONS);
    expect(internals.dimmed()).toBe(false);

    internals.loading.set(true);
    internals.options.set([]);
    expect(internals.rows()).toEqual(OPTIONS);
    expect(internals.stale()).toBe(true);
    expect(internals.dimmed()).toBe(true);
    expect(internals.activeOptionId()).toBeNull();

    internals.options.set(PAGE_TWO);
    internals.loading.set(false);
    expect(internals.rows()).toEqual(PAGE_TWO);
    expect(internals.stale()).toBe(false);
    expect(internals.dimmed()).toBe(false);
  });

  it('cannot select a row that is only kept for display', () => {
    const { internals, change } = setup({ localFilter: false, loading: false });
    internals.toggleOpen();
    internals.rows();
    internals.loading.set(true);
    internals.options.set([]);
    expect(internals.rows()).toHaveLength(3);
    internals.onListClick(rowClick(0));
    internals.onSearchKeydown(keyEvent('Enter'));
    expect(change).not.toHaveBeenCalled();
    expect(internals.open()).toBe(true);
  });

  it('holds the panel at its height for the time of the load', () => {
    const { component, internals } = setup({ localFilter: false, loading: false });
    Object.assign(component, {
      panel: () => ({ nativeElement: { getBoundingClientRect: () => ({ height: 343.2 }) } }),
    });
    flushEffects(component);
    expect(internals.heldHeight()).toBeNull();
    internals.loading.set(true);
    flushEffects(component);
    expect(internals.heldHeight()).toBe(343.2);
    internals.loading.set(false);
    flushEffects(component);
    expect(internals.heldHeight()).toBeNull();
  });

  it('shows the real empty state once the load ends with nothing', () => {
    const { internals } = setup({ localFilter: false, loading: false });
    internals.rows();
    internals.loading.set(true);
    internals.options.set([]);
    internals.rows();
    internals.loading.set(false);
    expect(internals.rows()).toEqual([]);
    expect(internals.stale()).toBe(false);
  });
});

describe('ComboboxComponent tab order', () => {
  it('Shift+Tab on the search closes the panel and returns to the trigger', () => {
    const { component, internals } = paged();
    const trigger = focusable();
    Object.assign(component, { trigger: trigger.ref });
    internals.toggleOpen();
    const event = keyEvent('Tab', true);
    internals.onSearchKeydown(event);
    expect(internals.open()).toBe(false);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });

  it('Tab on the search moves on to the action when there is one', () => {
    for (const inputs of [{}, { error: 'Could not load projects.' }]) {
      const { internals } = paged(inputs);
      internals.toggleOpen();
      expect(internals.hasAction()).toBe(true);
      const event = keyEvent('Tab');
      internals.onSearchKeydown(event);
      expect(internals.open()).toBe(true);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
  });

  it('Tab on the last control closes the panel instead of leaving it open behind', () => {
    const last = setup();
    last.internals.toggleOpen();
    expect(last.internals.hasAction()).toBe(false);
    const fromSearch = keyEvent('Tab');
    last.internals.onSearchKeydown(fromSearch);
    expect(last.internals.open()).toBe(false);
    expect(fromSearch.preventDefault).toHaveBeenCalled();

    const { component, internals } = paged();
    const trigger = focusable();
    Object.assign(component, { trigger: trigger.ref });
    internals.toggleOpen();
    const back = keyEvent('Tab', true);
    internals.onActionKeydown(back);
    expect(internals.open()).toBe(true);
    expect(back.preventDefault).not.toHaveBeenCalled();
    const fromAction = keyEvent('Tab');
    internals.onActionKeydown(fromAction);
    expect(internals.open()).toBe(false);
    expect(fromAction.preventDefault).toHaveBeenCalled();
    expect(trigger.focus).toHaveBeenCalledTimes(1);
  });

  it('the down arrow past the last option reaches Try again, and the up arrow comes back', () => {
    const { component, internals, loadMore } = paged({ error: 'Could not load projects.' });
    const action = focusable();
    const search = focusable();
    Object.assign(component, { action: action.ref, search: search.ref });
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(action.focus).not.toHaveBeenCalled();
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(action.focus).toHaveBeenCalledTimes(1);
    expect(loadMore).not.toHaveBeenCalled();

    const up = keyEvent('ArrowUp');
    internals.onActionKeydown(up);
    expect(up.preventDefault).toHaveBeenCalled();
    expect(search.focus).toHaveBeenCalledTimes(1);
  });

  it('the down arrow reaches Try again when the first load failed', () => {
    const { component, internals } = paged({ options: [], error: 'Could not load projects.' });
    const action = focusable();
    Object.assign(component, { action: action.ref });
    internals.toggleOpen();
    internals.onSearchKeydown(keyEvent('ArrowDown'));
    expect(action.focus).toHaveBeenCalledTimes(1);
  });
});

describe('ComboboxComponent theme change while open', () => {
  it('reads the panel colours again on a theme change and after its transition, until closed', () => {
    const observers: { callback: () => void; disconnect: ReturnType<typeof vi.fn> }[] = [];
    const observe = vi.fn();
    vi.stubGlobal(
      'MutationObserver',
      class {
        readonly disconnect = vi.fn();
        readonly observe = observe;
        constructor(callback: () => void) {
          observers.push({ callback, disconnect: this.disconnect });
        }
      },
    );
    let ink = 'black';
    vi.stubGlobal('getComputedStyle', () => ({ color: ink, getPropertyValue: () => '' }));
    const listeners = new Set<(event: Event) => void>();
    const root = {
      addEventListener: (_: string, listener: (event: Event) => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: (event: Event) => void) =>
        listeners.delete(listener),
    };
    const { internals } = setup({}, {
      ownerDocument: { documentElement: root },
    } as unknown as Partial<HTMLElement>);
    const transitionEnd = (containsHost: boolean) => {
      const event = { target: { contains: () => containsHost } } as unknown as Event;
      for (const listener of listeners) listener(event);
    };

    internals.toggleOpen();
    expect(internals.panelTokens()).toEqual({ color: 'black' });
    expect(observe).toHaveBeenCalledWith(root, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-theme', 'data-accent', 'data-style'],
    });

    ink = 'grey';
    observers[0]?.callback();
    expect(internals.panelTokens()).toEqual({ color: 'grey' });

    ink = 'white';
    transitionEnd(false);
    expect(internals.panelTokens()).toEqual({ color: 'grey' });
    transitionEnd(true);
    expect(internals.panelTokens()).toEqual({ color: 'white' });

    internals.close(false);
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(listeners.size).toBe(0);
  });
});

describe('ComboboxComponent error', () => {
  it('replaces the empty message with the error and emits retry', () => {
    const { internals, retry } = paged({ options: [], error: 'Could not load projects.' });
    expect(internals.emptyMessage()).toBeNull();
    internals.onRetryClick();
    expect(retry).toHaveBeenCalledTimes(1);
    internals.error.set(null);
    expect(internals.emptyMessage()).toBe('Nothing to choose from.');
  });
});

describe('ComboboxComponent variant', () => {
  it('is outlined unless asked otherwise', () => {
    expect(setup().internals.quiet()).toBe(false);
    expect(setup({ variant: 'outlined' }).internals.quiet()).toBe(false);
  });

  it('quiet marks the trigger and keeps the invalid flag', () => {
    const { component, internals } = setup({ variant: 'quiet', invalid: true });
    expect(internals.quiet()).toBe(true);
    expect(component.invalid()).toBe(true);
  });

  it('quiet opens and closes like the outlined trigger', () => {
    const { internals } = setup({ variant: 'quiet' });
    internals.toggleOpen();
    expect(internals.open()).toBe(true);
    expect(internals.quiet()).toBe(true);
    internals.toggleOpen();
    expect(internals.open()).toBe(false);
    expect(internals.quiet()).toBe(true);
  });

  it('quiet stays shut while disabled', () => {
    const { component, internals } = setup({ variant: 'quiet' });
    component.setDisabledState(true);
    internals.toggleOpen();
    expect(internals.open()).toBe(false);
  });
});
