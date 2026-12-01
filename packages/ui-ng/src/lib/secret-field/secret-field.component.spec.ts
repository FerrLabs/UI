import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import type { Signal, WritableSignal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { SecretFieldComponent } from './secret-field.component';
import { actionName, DEFAULT_SECRET_FIELD_LABELS, remaskSeconds } from './secret-field.model';

interface Internals {
  value: WritableSignal<string | null>;
  error: WritableSignal<string | null>;
  revealed: Signal<boolean>;
  loading: Signal<boolean>;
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
  messageId: string;
  toggle(): void;
  copy(): void;
  selectAll(event: Event): void;
}

const SECRET = 'whsec_4f9a1c77d2';

function setup(inputs: Record<string, unknown> = {}, clipboard: unknown = undefined) {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const component = createComponent(
    SecretFieldComponent,
    { value: SECRET, error: null, ariaLabel: 'Webhook secret', ...inputs },
    {
      providers: [
        {
          provide: DOCUMENT,
          useValue: {
            defaultView: {
              navigator: { clipboard: clipboard === undefined ? { writeText } : clipboard },
            },
          },
        },
      ],
    },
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

  it('describes the control as hidden while masked and drops it once shown', () => {
    const { internals } = setup();
    expect(internals.describedBy()).toBe(internals.maskedId);
    internals.toggle();
    expect(internals.describedBy()).toBeNull();
  });

  it('reports each change once and announces it', () => {
    const { internals, revealedChange } = setup();
    internals.toggle();
    expect(revealedChange.mock.calls).toEqual([[true]]);
    expect(internals.announcement()).toBe('Shown. Hides again in 30 seconds.');
    internals.toggle();
    expect(revealedChange.mock.calls).toEqual([[true], [false]]);
    expect(internals.announcement()).toBe('Hidden.');
  });

  it('selects the whole value on focus only while shown', () => {
    const { internals } = setup();
    const select = vi.fn();
    const event = { target: { select } } as unknown as Event;
    internals.selectAll(event);
    expect(select).not.toHaveBeenCalled();
    internals.toggle();
    internals.selectAll(event);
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
    expect(internals.announcement()).toBe('Hidden.');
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
    expect(internals.announcement()).toBe('Shown.');
    vi.advanceTimersByTime(600_000);
    expect(internals.revealed()).toBe(true);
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
    expect(internals.announcement()).toBe('Copied to clipboard.');
    expect(copied).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1599);
    expect(internals.justCopied()).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(internals.justCopied()).toBe(false);
  });

  it('says how to recover when the clipboard refuses', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const { internals, copied } = setup({}, { writeText });
    internals.copy();
    await vi.advanceTimersByTimeAsync(0);
    expect(internals.justCopied()).toBe(false);
    expect(copied).not.toHaveBeenCalled();
    expect(internals.message()).toBe(DEFAULT_SECRET_FIELD_LABELS.copyFailed);
    expect(internals.describedBy()).toBe(internals.messageId);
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
    internals.value.set(SECRET);
    flushEffects(component);
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(SECRET);
    expect(internals.revealed()).toBe(false);
    expect(internals.loading()).toBe(false);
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
