import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  applyOrder,
  movableIds,
  moveToPosition,
  moveToRow,
  sameOrder,
  type Orderable,
} from './reorder';

const list = (spec: string): Orderable[] =>
  spec.split(' ').map((token) => ({
    id: token.replace('*', ''),
    ...(token.endsWith('*') ? { pinned: true } : {}),
  }));

const ids = (items: readonly Orderable[]): string =>
  items.map((item) => item.id + (item.pinned ? '*' : '')).join(' ');

const orderables = fc
  .uniqueArray(fc.string({ minLength: 1, maxLength: 3 }), { maxLength: 12 })
  .chain((names) =>
    fc.tuple(
      ...names.map((id) =>
        fc.boolean().map((pinned): Orderable => (pinned ? { id, pinned } : { id })),
      ),
    ),
  );

describe('movableIds', () => {
  it('lists the ids of the rows that can move, in order', () => {
    expect(movableIds(list('all* a b c'))).toEqual(['a', 'b', 'c']);
  });

  it('is empty when every row is pinned', () => {
    expect(movableIds(list('a* b*'))).toEqual([]);
  });
});

describe('sameOrder', () => {
  it('tells equal orders from different ones', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameOrder(['a', 'b'], ['a'])).toBe(false);
  });
});

describe('moveToPosition', () => {
  it('moves a row down and up among the movable rows', () => {
    expect(ids(moveToPosition(list('a b c d'), 'a', 2))).toBe('b c a d');
    expect(ids(moveToPosition(list('a b c d'), 'd', 1))).toBe('a d b c');
  });

  it('clamps to the first and last movable place', () => {
    expect(ids(moveToPosition(list('a b c'), 'b', -1))).toBe('b a c');
    expect(ids(moveToPosition(list('a b c'), 'b', 99))).toBe('a c b');
  });

  it('counts places without the pinned rows and leaves them where they are', () => {
    expect(ids(moveToPosition(list('all* a b c'), 'c', 0))).toBe('all* c a b');
    expect(ids(moveToPosition(list('a top* b c end*'), 'a', 2))).toBe('b top* c a end*');
  });

  it('returns the same list when nothing moves', () => {
    const items = list('all* a b');
    expect(moveToPosition(items, 'a', 0)).toBe(items);
    expect(moveToPosition(items, 'a', -1)).toBe(items);
    expect(moveToPosition(items, 'all', 1)).toBe(items);
    expect(moveToPosition(items, 'missing', 1)).toBe(items);
  });
});

describe('moveToRow', () => {
  it('puts the row at the index of the target row', () => {
    expect(ids(moveToRow(list('a b c d'), 'a', 2))).toBe('b c a d');
    expect(ids(moveToRow(list('a b c d'), 'd', 0))).toBe('d a b c');
  });

  it('cannot take the place of a leading pinned row', () => {
    expect(ids(moveToRow(list('all* a b c'), 'c', 0))).toBe('all* c a b');
  });

  it('cannot take the place of a trailing pinned row', () => {
    expect(ids(moveToRow(list('a b c end*'), 'a', 3))).toBe('b c a end*');
  });

  it('clamps a row index outside the list', () => {
    expect(ids(moveToRow(list('a b c'), 'a', 42))).toBe('b c a');
    expect(ids(moveToRow(list('a b c'), 'c', -3))).toBe('c a b');
  });

  it('returns the same list for a pinned or unknown row, or an unchanged index', () => {
    const items = list('all* a b');
    expect(moveToRow(items, 'all', 2)).toBe(items);
    expect(moveToRow(items, 'missing', 2)).toBe(items);
    expect(moveToRow(items, 'b', 2)).toBe(items);
  });
});

describe('applyOrder', () => {
  it('sorts the movable rows by the given ids around the pinned rows', () => {
    expect(ids(applyOrder(list('all* a b c'), ['c', 'a', 'b']))).toBe('all* c a b');
  });

  it('puts rows missing from the ids last, in their current order', () => {
    expect(ids(applyOrder(list('a b new c other'), ['c', 'b', 'a']))).toBe('c b a new other');
  });

  it('ignores ids that are not in the list', () => {
    expect(ids(applyOrder(list('a b'), ['gone', 'b', 'a']))).toBe('b a');
  });
});

describe('any move', () => {
  it('keeps every row, and every pinned row at its index', () => {
    fc.assert(
      fc.property(orderables, fc.nat(12), fc.integer({ min: -2, max: 14 }), (items, pick, to) => {
        const id = items[pick % Math.max(items.length, 1)]?.id ?? 'missing';
        for (const result of [moveToPosition(items, id, to), moveToRow(items, id, to)]) {
          expect(result.map((item) => item.id).sort()).toEqual(items.map((item) => item.id).sort());
          items.forEach((item, index) => {
            if (item.pinned) expect(result[index]).toBe(item);
          });
          expect(movableIds(result).filter((other) => other !== id)).toEqual(
            movableIds(items).filter((other) => other !== id),
          );
        }
      }),
    );
  });

  it('lands on the requested movable position, clamped', () => {
    fc.assert(
      fc.property(orderables, fc.nat(12), fc.integer({ min: -2, max: 14 }), (items, pick, to) => {
        const movables = movableIds(items);
        fc.pre(movables.length > 0);
        const id = movables[pick % movables.length];
        const expected = Math.min(Math.max(to, 0), movables.length - 1);
        expect(movableIds(moveToPosition(items, id, to)).indexOf(id)).toBe(expected);
      }),
    );
  });

  it('applying the ids of a moved list to the original gives the moved list', () => {
    fc.assert(
      fc.property(orderables, fc.nat(12), fc.nat(12), (items, pick, to) => {
        const movables = movableIds(items);
        fc.pre(movables.length > 0);
        const result = moveToRow(items, movables[pick % movables.length], to);
        expect(applyOrder(items, movableIds(result))).toEqual(result);
      }),
    );
  });
});
