export interface ComboboxOption {
  readonly value: string;
  readonly label: string;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
}

export type ComboboxVariant = 'outlined' | 'quiet';

export const SEARCH_DEBOUNCE_MS = 250;
export const LOAD_MORE_THRESHOLD_PX = 48;

export type ComboboxIntent = 'next' | 'previous' | 'select' | 'close';

export type ComboboxEmpty = 'loading' | 'empty' | 'no-match';

export function filterOptions<T extends { readonly label: string; readonly hint?: string }>(
  options: readonly T[],
  query: string,
): readonly T[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter(
    (o) => o.label.toLowerCase().includes(q) || (o.hint?.toLowerCase().includes(q) ?? false),
  );
}

export function intentFor(key: string): ComboboxIntent | null {
  switch (key) {
    case 'ArrowDown':
      return 'next';
    case 'ArrowUp':
      return 'previous';
    case 'Enter':
      return 'select';
    case 'Escape':
      return 'close';
    default:
      return null;
  }
}

export function clampIndex(index: number, count: number): number {
  return Math.min(Math.max(index, 0), Math.max(count - 1, 0));
}

export function stepActive(active: number, count: number, intent: 'next' | 'previous'): number {
  return clampIndex(active + (intent === 'next' ? 1 : -1), count);
}

export function firstEnabledIndex(options: readonly ComboboxOption[]): number {
  return Math.max(
    options.findIndex((o) => !o.disabled),
    0,
  );
}

export function canLoadMore(hasMore: boolean, busy: boolean, alreadyRequested: boolean): boolean {
  return hasMore && !busy && !alreadyRequested;
}

export function isNearEnd(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
  threshold: number,
): boolean {
  return scrollHeight - scrollTop - clientHeight <= threshold;
}

export function emptyState(
  loading: boolean,
  totalCount: number,
  visibleCount: number,
  query: string,
): ComboboxEmpty | null {
  if (visibleCount > 0) return null;
  if (loading) return 'loading';
  return totalCount === 0 && query.trim() === '' ? 'empty' : 'no-match';
}

export function labelFor(
  options: readonly ComboboxOption[],
  value: string | null,
  picked: ComboboxOption | null,
): string | null {
  if (value === null) return null;
  const known = options.find((o) => o.value === value);
  if (known) return known.label;
  return picked?.value === value ? picked.label : value;
}

export interface PagingSnapshot {
  readonly count: number;
  readonly loadingMore: boolean;
  readonly hasMore: boolean;
  readonly failed: boolean;
}

export interface PagingTexts {
  readonly loadingMore: string;
  readonly loaded: (count: number) => string;
  readonly noMore: string;
}

export function pagingMessage(
  requested: boolean,
  before: PagingSnapshot,
  after: PagingSnapshot,
  texts: PagingTexts,
): string | null {
  if (after.loadingMore) return texts.loadingMore;
  if (!requested && !before.loadingMore) return null;
  if (after.failed) return '';
  if (after.count > before.count) {
    const loaded = texts.loaded(after.count);
    return after.hasMore ? loaded : `${loaded} ${texts.noMore}`;
  }
  if (!before.loadingMore) return null;
  return after.hasMore ? '' : texts.noMore;
}

export function shownRows(
  visible: readonly ComboboxOption[],
  loading: boolean,
  previous: readonly ComboboxOption[] | undefined,
): readonly ComboboxOption[] {
  return visible.length === 0 && loading && previous ? previous : visible;
}
