import { describe, expect, it } from 'vitest';
import {
  canLoadMore,
  clampIndex,
  type ComboboxOption,
  emptyState,
  filterOptions,
  firstEnabledIndex,
  intentFor,
  isNearEnd,
  labelFor,
  pagingMessage,
  type PagingSnapshot,
  shownRows,
  stepActive,
} from './combobox.model';

const OPTIONS: readonly ComboboxOption[] = [
  { value: 'wf-1', label: 'Nightly build', hint: 'Workflow' },
  { value: 'wf-2', label: 'Release train' },
  { value: 'ag-1', label: 'Triage agent', hint: 'Agent' },
];

describe('filterOptions', () => {
  it('returns every option for an empty or blank query', () => {
    expect(filterOptions(OPTIONS, '')).toBe(OPTIONS);
    expect(filterOptions(OPTIONS, '   ')).toBe(OPTIONS);
  });

  it('matches labels case-insensitively', () => {
    expect(filterOptions(OPTIONS, 'RELEASE').map((o) => o.value)).toEqual(['wf-2']);
  });

  it('matches hints', () => {
    expect(filterOptions(OPTIONS, 'agent').map((o) => o.value)).toEqual(['ag-1']);
  });

  it('does not match on the value', () => {
    expect(filterOptions(OPTIONS, 'wf-1')).toEqual([]);
  });

  it('trims the query', () => {
    expect(filterOptions(OPTIONS, '  train ').map((o) => o.value)).toEqual(['wf-2']);
  });
});

describe('intentFor', () => {
  it.each([
    ['ArrowDown', 'next'],
    ['ArrowUp', 'previous'],
    ['Enter', 'select'],
    ['Escape', 'close'],
  ] as const)('%s maps to %s', (key, intent) => {
    expect(intentFor(key)).toBe(intent);
  });

  it.each(['a', ' ', 'Tab', 'Home'])('ignores %s', (key) => {
    expect(intentFor(key)).toBeNull();
  });
});

describe('stepActive', () => {
  it('moves down and up', () => {
    expect(stepActive(1, 4, 'next')).toBe(2);
    expect(stepActive(2, 4, 'previous')).toBe(1);
  });

  it('clamps at both ends instead of wrapping', () => {
    expect(stepActive(3, 4, 'next')).toBe(3);
    expect(stepActive(0, 4, 'previous')).toBe(0);
  });

  it('stays at zero with no options', () => {
    expect(stepActive(0, 0, 'next')).toBe(0);
    expect(stepActive(0, 0, 'previous')).toBe(0);
  });
});

describe('clampIndex', () => {
  it('pulls a stale cursor back into a shrunken list', () => {
    expect(clampIndex(7, 3)).toBe(2);
  });

  it('never goes negative', () => {
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(5, 0)).toBe(0);
  });
});

describe('emptyState', () => {
  it('is null while options are visible, even when loading', () => {
    expect(emptyState(false, 3, 2, 'x')).toBeNull();
    expect(emptyState(true, 3, 2, 'x')).toBeNull();
  });

  it('reports loading when nothing is visible', () => {
    expect(emptyState(true, 0, 0, '')).toBe('loading');
    expect(emptyState(true, 3, 0, 'zzz')).toBe('loading');
  });

  it('reports empty when there are no options and no query', () => {
    expect(emptyState(false, 0, 0, '')).toBe('empty');
    expect(emptyState(false, 0, 0, '   ')).toBe('empty');
  });

  it('reports no match when a query filtered everything out', () => {
    expect(emptyState(false, 3, 0, 'zzz')).toBe('no-match');
  });

  it('reports no match when a server search returned nothing', () => {
    expect(emptyState(false, 0, 0, 'zzz')).toBe('no-match');
  });
});

describe('labelFor', () => {
  it('is null without a value', () => {
    expect(labelFor(OPTIONS, null, null)).toBeNull();
  });

  it('uses the label of the matching option', () => {
    expect(labelFor(OPTIONS, 'wf-2', null)).toBe('Release train');
  });

  it('keeps the picked label when a server search drops the option', () => {
    const picked = OPTIONS[0];
    expect(labelFor([], 'wf-1', picked)).toBe('Nightly build');
  });

  it('prefers the live option over a stale picked one', () => {
    const renamed = [{ value: 'wf-1', label: 'Nightly build v2' }];
    expect(labelFor(renamed, 'wf-1', OPTIONS[0])).toBe('Nightly build v2');
  });

  it('falls back to the raw value for a value written before options load', () => {
    expect(labelFor([], 'wf-9', null)).toBe('wf-9');
  });

  it('ignores a picked option that no longer matches the value', () => {
    expect(labelFor([], 'wf-9', OPTIONS[0])).toBe('wf-9');
  });
});

describe('firstEnabledIndex', () => {
  it('skips leading disabled options', () => {
    const options = [
      { value: 'a', label: 'A', disabled: true },
      { value: 'b', label: 'B', disabled: true },
      { value: 'c', label: 'C' },
    ];
    expect(firstEnabledIndex(options)).toBe(2);
  });

  it('is the first row when nothing is disabled, everything is, or the list is empty', () => {
    expect(firstEnabledIndex(OPTIONS)).toBe(0);
    expect(firstEnabledIndex([{ value: 'a', label: 'A', disabled: true }])).toBe(0);
    expect(firstEnabledIndex([])).toBe(0);
  });
});

describe('canLoadMore', () => {
  it('needs more pages, no request in flight and none already asked', () => {
    expect(canLoadMore(true, false, false)).toBe(true);
    expect(canLoadMore(false, false, false)).toBe(false);
    expect(canLoadMore(true, true, false)).toBe(false);
    expect(canLoadMore(true, false, true)).toBe(false);
  });
});

describe('isNearEnd', () => {
  it('is true within the threshold of the bottom, including a list that does not scroll', () => {
    expect(isNearEnd(152, 100, 300, 48)).toBe(true);
    expect(isNearEnd(151, 100, 300, 48)).toBe(false);
    expect(isNearEnd(0, 100, 100, 48)).toBe(true);
  });
});

describe('pagingMessage', () => {
  const texts = {
    loadingMore: 'Loading more',
    loaded: (count: number) => `${count} loaded`,
    noMore: 'No more',
  };
  const idle: PagingSnapshot = { count: 10, loadingMore: false, hasMore: true, failed: false };
  const loading: PagingSnapshot = { ...idle, loadingMore: true };

  it('says a page is loading whatever came before', () => {
    expect(pagingMessage(false, idle, loading, texts)).toBe('Loading more');
  });

  it('keeps the current message for changes nobody asked a page for', () => {
    expect(pagingMessage(false, idle, { ...idle, count: 20 }, texts)).toBeNull();
    expect(pagingMessage(false, idle, { ...idle, hasMore: false }, texts)).toBeNull();
  });

  it('counts the results once the page is in, and says when it was the last', () => {
    expect(pagingMessage(true, loading, { ...idle, count: 20 }, texts)).toBe('20 loaded');
    expect(pagingMessage(true, loading, { ...idle, count: 13, hasMore: false }, texts)).toBe(
      '13 loaded No more',
    );
    expect(pagingMessage(true, idle, { ...idle, count: 20 }, texts)).toBe('20 loaded');
  });

  it('clears on a failure and on a page that brought nothing but has more', () => {
    expect(pagingMessage(true, loading, { ...idle, failed: true }, texts)).toBe('');
    expect(pagingMessage(true, loading, idle, texts)).toBe('');
  });

  it('says there is no more when an empty page ends the list', () => {
    expect(pagingMessage(true, loading, { ...idle, hasMore: false }, texts)).toBe('No more');
  });

  it('keeps waiting while a requested page has not shown any sign yet', () => {
    expect(pagingMessage(true, idle, idle, texts)).toBeNull();
  });
});

describe('shownRows', () => {
  it('falls back to the previous rows only while loading with nothing to show', () => {
    expect(shownRows([], true, OPTIONS)).toBe(OPTIONS);
    expect(shownRows([], false, OPTIONS)).toEqual([]);
    expect(shownRows([], true, undefined)).toEqual([]);
    const next = OPTIONS.slice(0, 1);
    expect(shownRows(next, true, OPTIONS)).toBe(next);
  });
});
