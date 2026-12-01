import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import type { Signal, WritableSignal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { SecretFieldComponent } from './secret-field.component';
import {
  actionName,
  DEFAULT_SECRET_FIELD_LABELS,
  MASK_DOTS,
  remaskSeconds,
  resolveSecretFieldLabels,
  secondsUntil,
} from './secret-field.model';

interface Internals {
  value: WritableSignal<string | null>;
  error: WritableSignal<string | null>;
  revealed: Signal<boolean>;
  loading: Signal<boolean>;
  revealLoading: Signal<boolean>;
  copyLoading: Signal<boolean>;
  counting: Signal<boolean>;
  copyFailed: Signal<boolean>;
  shownValue: Signal<string>;
  remaining: Signal<number>;
  justCopied: Signal<boolean>;
  toggleText: Signal<string>;
  toggleName: Signal<string>;
  copyName: Signal<string>;
  message: Signal<string | null>;
  describedBy: Signal<string | null>;
  announcement: Signal<string>;
  maskedId: string;
  keptId: string;
  messageId: string;
  toggle(): void;
  copy(): void;
  onControlFocus(event: Event): void;
  onControlBlur(): void;
}

type Listener = () => void;

class FakeTarget {
  private readonly listeners = new Map<string, Set<Listener>>();

  addEventListener(type: string, listener: Listener): void {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }

  count(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }
}

class FakeWindow extends FakeTarget {
  constructor(readonly navigator: { clipboard: unknown }) {
    super();
  }
}

class FakeDocument extends FakeTarget {
  visibilityState: 'visible' | 'hidden' = 'visible';

  constructor(readonly defaultView: FakeWindow) {
    super();
  }

  hideTab(): void {
    this.visibilityState = 'hidden';
    this.dispatch('visibilitychange');
  }
}

const ANNOUNCE_MS = 100;

function focusEvent() {
  const select = vi.fn();
  return { event: { target: { select } } as unknown as Event, select };
}

const SECRET = 'whsec_4f9a1c77d2';

function setup(inputs: Record<string, unknown> = {}, clipboard: unknown = undefined) {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const view = new FakeWindow({ clipboard: clipboard === undefined ? { writeText } : clipboard });
  const document = new FakeDocument(view);
  const component = createComponent(
    SecretFieldComponent,
    { value: SECRET, error: null, ariaLabel: 'Webhook secret', ...inputs },
    { providers: [{ provide: DOCUMENT, useValue: document }] },
  );
  const requested = vi.fn();
  const revealedChange = vi.fn();
  const copied = vi.fn();
  component.valueRequest.subscribe(requested);
  component.revealedChange.subscribe(revealedChange);
  component.copied.subscribe(copied);
  return {
    component,
    internals: component as unknown as Internals,
    document,
    view,
    writeText,
    requested,
    revealedChange,
    copied,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('secret field model', () => {
  it('turns unusable delays into no auto-remask', () => {
    expect(remaskSeconds(30)).toBe(30);
    expect(remaskSeconds(12.9)).toBe(12);
    expect(remaskSeconds(0)).toBe(0);
    expect(remaskSeconds(-5)).toBe(0);
    expect(remaskSeconds(Number.NaN)).toBe(0);
    expect(remaskSeconds(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('names an action after its subject', () => {
    expect(actionName('Copy', 'Webhook secret')).toBe('Copy Webhook secret');
  });

  it('announces the delay only when there is one', () => {
    expect(DEFAULT_SECRET_FIELD_LABELS.shown(30)).toBe('Shown. Hides again in 30 seconds.');
    expect(DEFAULT_SECRET_FIELD_LABELS.shown(0)).toBe('Shown.');
  });

  it('counts whole seconds left until a deadline and never goes below zero', () => {
    expect(secondsUntil(30_000, 0)).toBe(30);
    expect(secondsUntil(30_000, 29_001)).toBe(1);
    expect(secondsUntil(30_000, 30_000)).toBe(0);
    expect(secondsUntil(30_000, 95_000)).toBe(0);
  });

  it('keeps the default of a label passed as undefined', () => {
    const labels = resolveSecretFieldLabels({
      show: 'Afficher',
      copyFailed: undefined,
      hidesSoon: undefined,
      keptShown: undefined,
    });
    expect(labels.show).toBe('Afficher');
    expect(labels.copyFailed).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
    expect(labels.hidesSoon(4)).toBe('Hides in 4 seconds.');
    expect(labels.keptShown).toBe(DEFAULT_SECRET_FIELD_LABELS.keptShown);
  });

  it('tells the user to show the value after a failed copy, without claiming it is shown', () => {
    expect(DEFAULT_SECRET_FIELD_LABELS.copyFailed).toBe(
      'Could not copy. Show the value, then select it and copy it yourself.',
    );
  });

  it('draws the mask with text so it survives forced colours', () => {
    expect(MASK_DOTS).toHaveLength(12);
    expect(MASK_DOTS.trim()).not.toBe('');
  });
});

describe('SecretFieldComponent masking', () => {
  it('keeps the value out of the control until it is shown', () => {
    const { internals } = setup();
    expect(internals.revealed()).toBe(false);
    expect(internals.shownValue()).toBe('');
    expect(internals.toggleText()).toBe('Show');
    internals.toggle();
    expect(internals.shownValue()).toBe(SECRET);
    expect(internals.toggleText()).toBe('Hide');
    internals.toggle();
    expect(internals.shownValue()).toBe('');
  });

  it('names both buttons after the field and follows the toggle state', () => {
    const { internals } = setup();
    expect(internals.toggleName()).toBe('Show Webhook secret');
    expect(internals.copyName()).toBe('Copy Webhook secret');
    internals.toggle();
    expect(internals.toggleName()).toBe('Hide Webhook secret');
  });

  it('describes the control as hidden while masked, then says focus keeps it shown', () => {
    const { internals } = setup();
    expect(internals.describedBy()).toBe(internals.maskedId);
    internals.toggle();
    expect(internals.describedBy()).toBe(internals.keptId);
  });

  it('has nothing to add once shown without a delay', () => {
    const { internals } = setup({ revealSeconds: 0 });
    internals.toggle();
    expect(internals.describedBy()).toBeNull();
  });

  it('reports each change once and announces it', () => {
    const { internals, revealedChange } = setup();
    internals.toggle();
    expect(revealedChange.mock.calls).toEqual([[true]]);
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Shown. Hides again in 30 seconds.');
    internals.toggle();
    expect(revealedChange.mock.calls).toEqual([[true], [false]]);
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Hidden.');
  });

  it('selects the whole value on focus only while shown', () => {
    const { internals } = setup();
    const { event, select } = focusEvent();
    internals.onControlFocus(event);
    expect(select).not.toHaveBeenCalled();
    internals.onControlBlur();
    internals.toggle();
    internals.onControlFocus(event);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it('uses translated labels', () => {
    const { internals } = setup({ labels: { show: 'Afficher', copy: 'Copier' } });
    expect(internals.toggleName()).toBe('Afficher Webhook secret');
    expect(internals.copyName()).toBe('Copier Webhook secret');
    internals.toggle();
    expect(internals.toggleText()).toBe('Hide');
  });
});

describe('SecretFieldComponent auto-remask', () => {
  it('counts down and masks again when the delay runs out', () => {
    const { internals, revealedChange } = setup({ revealSeconds: 3 });
    internals.toggle();
    expect(internals.remaining()).toBe(3);
    vi.advanceTimersByTime(2000);
    expect(internals.remaining()).toBe(1);
    expect(internals.revealed()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(internals.revealed()).toBe(false);
    expect(internals.shownValue()).toBe('');
    expect(internals.remaining()).toBe(0);
    expect(revealedChange).toHaveBeenLastCalledWith(false);
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Hidden.');
  });

  it('masks at the wall-clock deadline even when the timer was throttled', () => {
    const { internals } = setup({ revealSeconds: 30 });
    internals.toggle();
    vi.advanceTimersByTime(1000);
    expect(internals.remaining()).toBe(29);
    vi.setSystemTime(Date.now() + 20_000);
    vi.advanceTimersByTime(250);
    expect(internals.remaining()).toBe(9);
    expect(internals.revealed()).toBe(true);
    vi.setSystemTime(Date.now() + 60_000);
    vi.advanceTimersByTime(250);
    expect(internals.revealed()).toBe(false);
    expect(internals.shownValue()).toBe('');
  });

  it('says once that it is about to hide', () => {
    const { internals } = setup({ revealSeconds: 8 });
    internals.toggle();
    vi.advanceTimersByTime(2900);
    expect(internals.announcement()).toBe('Shown. Hides again in 8 seconds.');
    vi.advanceTimersByTime(100 + ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Hides in 5 seconds.');
    vi.advanceTimersByTime(2000);
    expect(internals.announcement()).toBe('Hides in 5 seconds.');
    expect(internals.remaining()).toBe(3);
  });

  it('still warns with the default text when the warning label is passed as undefined', () => {
    const { internals } = setup({ revealSeconds: 8, labels: { hidesSoon: undefined } });
    internals.toggle();
    expect(() => vi.advanceTimersByTime(3000 + ANNOUNCE_MS)).not.toThrow();
    expect(internals.announcement()).toBe('Hides in 5 seconds.');
    expect(internals.revealed()).toBe(true);
  });

  it('gives no warning when the whole delay is shorter than the warning', () => {
    const { internals } = setup({ revealSeconds: 3 });
    internals.toggle();
    vi.advanceTimersByTime(2500);
    expect(internals.announcement()).toBe('Shown. Hides again in 3 seconds.');
  });

  it('restarts the delay on each reveal and stops it when hidden by hand', () => {
    const { internals, revealedChange } = setup({ revealSeconds: 3 });
    internals.toggle();
    vi.advanceTimersByTime(2000);
    internals.toggle();
    vi.advanceTimersByTime(5000);
    expect(revealedChange).toHaveBeenCalledTimes(2);
    internals.toggle();
    expect(internals.remaining()).toBe(3);
    vi.advanceTimersByTime(2000);
    expect(internals.revealed()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(internals.revealed()).toBe(false);
  });

  it('stays shown when the delay is zero', () => {
    const { internals } = setup({ revealSeconds: 0 });
    internals.toggle();
    expect(internals.remaining()).toBe(0);
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Shown.');
    vi.advanceTimersByTime(600_000);
    expect(internals.revealed()).toBe(true);
  });
});

describe('SecretFieldComponent while the value is being read', () => {
  it('holds the countdown while the value has focus and restarts it when focus leaves', () => {
    const { internals } = setup({ revealSeconds: 3 });
    internals.toggle();
    vi.advanceTimersByTime(2000);
    expect(internals.remaining()).toBe(1);
    internals.onControlFocus(focusEvent().event);
    expect(internals.counting()).toBe(false);
    expect(internals.remaining()).toBe(3);
    vi.advanceTimersByTime(120_000);
    expect(internals.revealed()).toBe(true);
    expect(internals.shownValue()).toBe(SECRET);

    internals.onControlBlur();
    expect(internals.counting()).toBe(true);
    vi.advanceTimersByTime(2750);
    expect(internals.revealed()).toBe(true);
    vi.advanceTimersByTime(250);
    expect(internals.revealed()).toBe(false);
  });

  it('does not start counting when the value is shown while already focused', () => {
    const { internals } = setup({ revealSeconds: 3 });
    internals.onControlFocus(focusEvent().event);
    internals.toggle();
    expect(internals.counting()).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(internals.revealed()).toBe(true);
  });

  it('leaving a masked field starts nothing', () => {
    const { internals, revealedChange } = setup({ revealSeconds: 3 });
    internals.onControlFocus(focusEvent().event);
    internals.onControlBlur();
    expect(internals.counting()).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(revealedChange).not.toHaveBeenCalled();
  });
});

describe('SecretFieldComponent when the page is hidden', () => {
  it('masks as soon as the tab is hidden, whatever the delay', () => {
    for (const revealSeconds of [30, 0]) {
      const { internals, document, revealedChange } = setup({ revealSeconds });
      internals.toggle();
      document.hideTab();
      expect(internals.revealed()).toBe(false);
      expect(internals.shownValue()).toBe('');
      expect(revealedChange.mock.calls).toEqual([[true], [false]]);
    }
  });

  it('masks even while the value has focus', () => {
    const { internals, document } = setup();
    internals.toggle();
    internals.onControlFocus(focusEvent().event);
    document.hideTab();
    expect(internals.shownValue()).toBe('');
  });

  it('stays shown when the tab becomes visible or the window only loses focus', () => {
    const { internals, document, view } = setup();
    internals.toggle();
    document.dispatch('visibilitychange');
    view.dispatch('blur');
    expect(internals.revealed()).toBe(true);
  });

  it('masks when the page is put away', () => {
    const { internals, view } = setup({ revealSeconds: 0 });
    internals.toggle();
    view.dispatch('pagehide');
    expect(internals.revealed()).toBe(false);
  });

  it('does not show a value that arrives after the tab was hidden', () => {
    const { component, internals, document, revealedChange } = setup({ value: null });
    internals.toggle();
    document.hideTab();
    internals.value.set(SECRET);
    flushEffects(component);
    expect(internals.shownValue()).toBe('');
    expect(revealedChange).not.toHaveBeenCalled();
  });

  it('listens once per field', () => {
    const { document, view } = setup();
    expect(document.count('visibilitychange')).toBe(1);
    expect(view.count('pagehide')).toBe(1);
  });
});

describe('SecretFieldComponent copy', () => {
  it('copies the real value without showing it and confirms for a moment', async () => {
    const { internals, writeText, copied } = setup();
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith(SECRET);
    expect(internals.revealed()).toBe(false);
    expect(internals.justCopied()).toBe(true);
    expect(copied).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
    await vi.advanceTimersByTimeAsync(1599 - ANNOUNCE_MS);
    expect(internals.justCopied()).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(internals.justCopied()).toBe(false);
  });

  it('empties the live region before each confirmation so a repeat is announced', async () => {
    const { internals } = setup();
    internals.copy();
    await vi.advanceTimersByTimeAsync(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.announcement()).toBe('');
    await vi.advanceTimersByTimeAsync(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
  });

  it('keeps the value hidden when the clipboard refuses and says how to copy it by hand', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const { internals, copied, revealedChange } = setup({}, { writeText });
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.justCopied()).toBe(false);
    expect(copied).not.toHaveBeenCalled();
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
    expect(internals.describedBy()).toBe(internals.messageId);
    expect(internals.revealed()).toBe(false);
    expect(internals.shownValue()).toBe('');
    expect(internals.counting()).toBe(false);
    expect(revealedChange).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(internals.shownValue()).toBe('');
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
  });

  it('drops the failure message once the value is shown', async () => {
    const { internals } = setup({}, null);
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
    internals.toggle();
    expect(internals.shownValue()).toBe(SECRET);
    expect(internals.message()).toBeNull();
    expect(internals.describedBy()).toBe(internals.keptId);
  });

  it('keeps counting down after a copy fails on a shown value, then drops the message with it', async () => {
    const { internals } = setup({ revealSeconds: 3 }, null);
    internals.toggle();
    await vi.advanceTimersByTimeAsync(1000);
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
    expect(internals.counting()).toBe(true);
    expect(internals.remaining()).toBe(2);
    await vi.advanceTimersByTimeAsync(2000);
    expect(internals.revealed()).toBe(false);
    expect(internals.message()).toBeNull();
  });

  it('fails the same way without a clipboard and clears the message on the next success', async () => {
    const missing = setup({}, null);
    missing.internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(missing.internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);

    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValue(undefined);
    const { internals } = setup({}, { writeText });
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.message()).toBeNull();
    expect(internals.justCopied()).toBe(true);
  });
});

describe('SecretFieldComponent value loaded on demand', () => {
  it('asks for the value on Show, waits, then shows it', () => {
    const { component, internals, requested, revealedChange } = setup({ value: null });
    internals.toggle();
    expect(requested).toHaveBeenCalledTimes(1);
    expect(internals.loading()).toBe(true);
    expect(internals.revealLoading()).toBe(true);
    expect(internals.copyLoading()).toBe(false);
    expect(internals.toggleName()).toBe('Show Webhook secret');
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Loading…');
    expect(internals.revealed()).toBe(false);
    expect(revealedChange).not.toHaveBeenCalled();
    internals.toggle();
    internals.copy();
    expect(requested).toHaveBeenCalledTimes(1);
    internals.value.set(SECRET);
    flushEffects(component);
    expect(internals.loading()).toBe(false);
    expect(internals.shownValue()).toBe(SECRET);
    expect(revealedChange.mock.calls).toEqual([[true]]);
  });

  it('asks for the value on Copy and copies it when it arrives, still masked', async () => {
    const { component, internals, requested, writeText } = setup({ value: null });
    internals.copy();
    expect(requested).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
    expect(internals.copyLoading()).toBe(true);
    expect(internals.revealLoading()).toBe(false);
    await vi.advanceTimersByTimeAsync(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Loading…');
    internals.value.set(SECRET);
    flushEffects(component);
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(SECRET);
    expect(internals.revealed()).toBe(false);
    expect(internals.loading()).toBe(false);
  });

  it('stays masked when the copy of a fetched value is refused', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('too late'));
    const { component, internals, revealedChange, copied } = setup({ value: null }, { writeText });
    internals.copy();
    internals.value.set(SECRET);
    flushEffects(component);
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith(SECRET);
    expect(internals.shownValue()).toBe('');
    expect(revealedChange).not.toHaveBeenCalled();
    expect(copied).not.toHaveBeenCalled();
    expect(internals.loading()).toBe(false);
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
  });

  it('stops waiting on an error, shows it, and asks again on the next try', () => {
    const { component, internals, requested, revealedChange } = setup({ value: null });
    internals.toggle();
    internals.error.set('Could not load the secret. Try again.');
    flushEffects(component);
    expect(internals.loading()).toBe(false);
    expect(internals.message()).toBe('Could not load the secret. Try again.');
    expect(internals.describedBy()).toBe(internals.messageId);
    expect(revealedChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(revealedChange).not.toHaveBeenCalled();
    internals.toggle();
    expect(requested).toHaveBeenCalledTimes(2);
  });

  it('gives the full delay from the moment the value arrives', () => {
    const { component, internals } = setup({ value: null, revealSeconds: 3 });
    internals.toggle();
    vi.advanceTimersByTime(2000);
    internals.value.set(SECRET);
    flushEffects(component);
    expect(internals.remaining()).toBe(3);
    vi.advanceTimersByTime(2750);
    expect(internals.revealed()).toBe(true);
    vi.advanceTimersByTime(250);
    expect(internals.revealed()).toBe(false);
  });

  it('masks again when the value is taken away while shown', () => {
    const { component, internals, revealedChange } = setup();
    internals.toggle();
    internals.value.set(null);
    flushEffects(component);
    expect(internals.loading()).toBe(false);
    expect(internals.toggleText()).toBe('Show');
    expect(revealedChange.mock.calls).toEqual([[true], [false]]);
  });
});
