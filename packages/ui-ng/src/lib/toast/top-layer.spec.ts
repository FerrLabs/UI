import { describe, expect, it, vi } from 'vitest';
import { isInToast, leaveTopLayer, raiseToTopLayer } from './top-layer';

function popover(options: { open?: boolean; focusInside?: boolean } = {}) {
  const calls: string[] = [];
  let open = options.open ?? false;
  const element = {
    ownerDocument: { activeElement: {} },
    matches: (selector: string) => selector === ':popover-open' && open,
    contains: () => options.focusInside ?? false,
    showPopover: vi.fn(() => {
      if (open) throw new Error('already open');
      open = true;
      calls.push('show');
    }),
    hidePopover: vi.fn(() => {
      open = false;
      calls.push('hide');
    }),
  };
  return { element: element as unknown as HTMLElement, calls, isOpen: () => open };
}

describe('raiseToTopLayer', () => {
  it('shows a closed popover', () => {
    const { element, calls } = popover();
    raiseToTopLayer(element);
    expect(calls).toEqual(['show']);
  });

  it('hides then shows an open popover so it goes back on top', () => {
    const { element, calls, isOpen } = popover({ open: true });
    raiseToTopLayer(element);
    expect(calls).toEqual(['hide', 'show']);
    expect(isOpen()).toBe(true);
  });

  it('leaves an open popover alone while focus is inside it', () => {
    const { element, calls } = popover({ open: true, focusInside: true });
    raiseToTopLayer(element);
    expect(calls).toEqual([]);
  });

  it('does nothing where the popover API is missing', () => {
    const element = { matches: vi.fn() } as unknown as HTMLElement;
    expect(() => raiseToTopLayer(element)).not.toThrow();
    expect(() => leaveTopLayer(element)).not.toThrow();
    expect(element.matches).not.toHaveBeenCalled();
  });
});

describe('leaveTopLayer', () => {
  it('hides an open popover', () => {
    const { element, calls } = popover({ open: true });
    leaveTopLayer(element);
    expect(calls).toEqual(['hide']);
  });

  it('does not hide a closed popover', () => {
    const { element, calls } = popover();
    leaveTopLayer(element);
    expect(calls).toEqual([]);
  });
});

describe('isInToast', () => {
  it('is true for a node inside the toast container', () => {
    const closest = vi.fn(() => ({}));
    expect(isInToast({ closest } as unknown as Node)).toBe(true);
    expect(closest).toHaveBeenCalledWith('flr-toast-container');
  });

  it('is false outside it and for nodes without closest', () => {
    expect(isInToast({ closest: () => null } as unknown as Node)).toBe(false);
    expect(isInToast({} as Node)).toBe(false);
  });
});
