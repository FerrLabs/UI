import { describe, expect, it } from 'vitest';
import { DEFAULT_REORDER_LABELS, fillReorderLabel } from './reorder-labels';

describe('fillReorderLabel', () => {
  it('replaces the label, position and total', () => {
    expect(
      fillReorderLabel(DEFAULT_REORDER_LABELS.pickedUp, { label: 'Work', position: 2, total: 13 }),
    ).toBe('Work picked up, position 2 of 13.');
  });

  it('replaces a placeholder used twice', () => {
    expect(fillReorderLabel('{label} et {label}', { label: 'Pro' })).toBe('Pro et Pro');
  });

  it('inserts the label as is, even when it looks like a placeholder or a pattern', () => {
    expect(fillReorderLabel('Reorder {label}', { label: '{total} $& $1', total: 3 })).toBe(
      'Reorder {total} $& $1',
    );
  });

  it('leaves unknown placeholders and missing values untouched', () => {
    expect(fillReorderLabel('{label} {position} {other}', { label: 'Work' })).toBe(
      'Work {position} {other}',
    );
  });
});
