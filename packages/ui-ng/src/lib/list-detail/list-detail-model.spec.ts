import { describe, expect, it } from 'vitest';
import {
  escapeAction,
  listDetailLayout,
  nextPhase,
  type ListDetailState,
} from './list-detail-model';

const state = (overrides: Partial<ListDetailState> = {}): ListDetailState => ({
  phase: 'closed',
  narrow: false,
  expanded: false,
  hasPlaceholder: false,
  ...overrides,
});

describe('nextPhase', () => {
  it('starts closed and opens with the selection', () => {
    expect(nextPhase(false, undefined)).toBe('closed');
    expect(nextPhase(true, undefined)).toBe('open');
    expect(nextPhase(true, 'closed')).toBe('open');
  });

  it('keeps the panel around to animate out when the selection clears', () => {
    expect(nextPhase(false, 'open')).toBe('leaving');
    expect(nextPhase(false, 'leaving')).toBe('leaving');
  });

  it('reopens straight from a leave in progress', () => {
    expect(nextPhase(true, 'leaving')).toBe('open');
  });

  it('stays closed when nothing was open', () => {
    expect(nextPhase(false, 'closed')).toBe('closed');
  });
});

describe('listDetailLayout', () => {
  it('gives the list the full width when nothing is selected and there is no placeholder', () => {
    expect(listDetailLayout(state())).toEqual({
      single: false,
      listHidden: false,
      asideShown: false,
    });
  });

  it('shows the placeholder beside the list when nothing is selected', () => {
    expect(listDetailLayout(state({ hasPlaceholder: true }))).toEqual({
      single: false,
      listHidden: false,
      asideShown: true,
    });
  });

  it('drops the placeholder on a narrow container', () => {
    expect(listDetailLayout(state({ hasPlaceholder: true, narrow: true }))).toEqual({
      single: true,
      listHidden: false,
      asideShown: false,
    });
  });

  it('splits list and detail when an item is selected', () => {
    expect(listDetailLayout(state({ phase: 'open' }))).toEqual({
      single: false,
      listHidden: false,
      asideShown: true,
    });
  });

  it.each([
    ['expanded', state({ phase: 'open', expanded: true })],
    ['narrow', state({ phase: 'open', narrow: true })],
  ])('hides the list behind the detail when %s', (_, value) => {
    expect(listDetailLayout(value)).toEqual({ single: true, listHidden: true, asideShown: true });
  });

  it('keeps the layout still while the panel animates out', () => {
    expect(listDetailLayout(state({ phase: 'leaving' }))).toEqual(
      listDetailLayout(state({ phase: 'open' })),
    );
    expect(listDetailLayout(state({ phase: 'leaving', expanded: true }))).toEqual(
      listDetailLayout(state({ phase: 'open', expanded: true })),
    );
  });

  it('ignores a stale expanded flag once closed', () => {
    expect(listDetailLayout(state({ expanded: true }))).toEqual(listDetailLayout(state()));
  });
});

describe('escapeAction', () => {
  it('does nothing without a selection', () => {
    expect(escapeAction(false, false, false)).toBeNull();
    expect(escapeAction(false, true, false)).toBeNull();
  });

  it('restores an expanded panel before closing it', () => {
    expect(escapeAction(true, true, false)).toBe('restore');
    expect(escapeAction(true, false, false)).toBe('close');
  });

  it('closes directly on a narrow container, where expanding does not apply', () => {
    expect(escapeAction(true, true, true)).toBe('close');
  });
});
