export interface Orderable {
  readonly id: string;
  readonly pinned?: boolean;
}

const movable = (item: Orderable) => !item.pinned;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function aroundPinned<T extends Orderable>(items: readonly T[], movables: readonly T[]): T[] {
  let next = 0;
  return items.map((item) => (item.pinned ? item : movables[next++]));
}

export function movableIds(items: readonly Orderable[]): string[] {
  return items.filter(movable).map((item) => item.id);
}

export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export function moveToPosition<T extends Orderable>(
  items: readonly T[],
  id: string,
  position: number,
): readonly T[] {
  const movables = items.filter(movable);
  const from = movables.findIndex((item) => item.id === id);
  if (from < 0) return items;
  const to = clamp(position, 0, movables.length - 1);
  return to === from ? items : aroundPinned(items, moved(movables, from, to));
}

export function moveToRow<T extends Orderable>(
  items: readonly T[],
  id: string,
  row: number,
): readonly T[] {
  const from = items.findIndex((item) => item.id === id);
  if (from < 0 || items[from].pinned) return items;
  const to = clamp(row, 0, items.length - 1);
  return to === from ? items : aroundPinned(items, moved(items, from, to).filter(movable));
}

export function applyOrder<T extends Orderable>(
  items: readonly T[],
  ids: readonly string[],
): readonly T[] {
  const rank = new Map(ids.map((id, index) => [id, index]));
  const placed = (item: T) => rank.get(item.id) ?? ids.length;
  const movables = items.filter(movable).sort((a, b) => placed(a) - placed(b));
  return aroundPinned(items, movables);
}
