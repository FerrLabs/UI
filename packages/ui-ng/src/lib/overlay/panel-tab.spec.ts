import { describe, expect, it, vi } from 'vitest';
import { enterPanelOnTab, leavePanelOnTab } from './panel-tab';

function fixture(activeIndex: number, count = 3) {
  const controls = Array.from({ length: count }, () => ({ focus: vi.fn() }));
  const panel = {
    querySelectorAll: () => controls,
    ownerDocument: { activeElement: controls[activeIndex] ?? null },
  } as unknown as HTMLElement;
  const trigger = { focus: vi.fn() };
  return { controls, panel, trigger: trigger as unknown as HTMLElement, focus: trigger.focus };
}

function tab(shiftKey = false, key = 'Tab') {
  return { key, shiftKey, preventDefault: vi.fn() } as unknown as KeyboardEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
  };
}

describe('enterPanelOnTab', () => {
  it('moves focus to the first control of the panel', () => {
    const { controls, panel } = fixture(0);
    const event = tab();
    enterPanelOnTab(event, panel);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(controls[0].focus).toHaveBeenCalled();
  });

  it('leaves Shift+Tab and other keys alone', () => {
    const { controls, panel } = fixture(0);
    const back = tab(true);
    const other = tab(false, 'Enter');
    enterPanelOnTab(back, panel);
    enterPanelOnTab(other, panel);
    expect(back.preventDefault).not.toHaveBeenCalled();
    expect(other.preventDefault).not.toHaveBeenCalled();
    expect(controls[0].focus).not.toHaveBeenCalled();
  });

  it('does nothing without a panel or without controls', () => {
    const event = tab();
    enterPanelOnTab(event, undefined);
    enterPanelOnTab(event, fixture(0, 0).panel);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});

describe('leavePanelOnTab', () => {
  it('hands focus to the trigger and asks to close on Tab from the last control', () => {
    const { panel, trigger, focus } = fixture(2);
    const event = tab();
    expect(leavePanelOnTab(event, panel, trigger)).toBe(true);
    expect(focus).toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('keeps the panel open on Tab from a middle control', () => {
    const { panel, trigger, focus } = fixture(1);
    expect(leavePanelOnTab(tab(), panel, trigger)).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });

  it('stops on the trigger on Shift+Tab from the first control, without closing', () => {
    const { panel, trigger, focus } = fixture(0);
    const event = tab(true);
    expect(leavePanelOnTab(event, panel, trigger)).toBe(false);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(focus).toHaveBeenCalled();
  });

  it('ignores Shift+Tab from other controls and other keys', () => {
    const { panel, trigger, focus } = fixture(1);
    expect(leavePanelOnTab(tab(true), panel, trigger)).toBe(false);
    expect(leavePanelOnTab(tab(false, 'ArrowDown'), panel, trigger)).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });
});
