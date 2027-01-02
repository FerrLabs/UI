import '@angular/compiler';
import { Clipboard } from '@angular/cdk/clipboard';
import type { Signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideLiveAnnouncerStub } from '../testing/live-announcer-stub';
import { createComponent } from '../testing/component-harness';
import { CopyFieldComponent } from './copy-field.component';
import { DEFAULT_COPY_FIELD_LABELS, resolveCopyFieldLabels } from './copy-field.model';

interface Internals {
  justCopied: Signal<boolean>;
  copyFailed: Signal<boolean>;
  empty: Signal<boolean>;
  copyName: Signal<string>;
  message: Signal<string | null>;
  describedBy: Signal<string | null>;
  messageId: string;
  copy(): void;
  selectAll(event: Event): void;
}

const COPIED_RESET_MS = 1600;
const URL = 'https://api.example.test/webhooks/sonarqube/4f9a1c77d2';

function setup(
  inputs: Record<string, unknown> = {},
  clipboardCopy = vi.fn().mockReturnValue(true),
) {
  const announce = vi.fn();
  const component = createComponent(
    CopyFieldComponent,
    { value: URL, ariaLabel: 'Webhook URL', labels: {}, ...inputs },
    {
      providers: [
        provideLiveAnnouncerStub(announce),
        { provide: Clipboard, useValue: { copy: clipboardCopy } },
      ],
    },
  );
  const copied = vi.fn();
  component.copied.subscribe(copied);
  return { internals: component as unknown as Internals, clipboardCopy, announce, copied };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('copy field labels', () => {
  it('keeps the default of a label passed as undefined', () => {
    const labels = resolveCopyFieldLabels({ copy: 'Copier', copyFailed: undefined });
    expect(labels.copy).toBe('Copier');
    expect(labels.copyFailed).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
    expect(labels.copied).toBe(DEFAULT_COPY_FIELD_LABELS.copied);
  });

  it('tells the user how to copy by hand after a failure', () => {
    expect(DEFAULT_COPY_FIELD_LABELS.copyFailed).toBe(
      'Could not copy. Select the value and copy it yourself.',
    );
  });
});

describe('CopyFieldComponent naming', () => {
  it('names the copy button after the field', () => {
    expect(setup().internals.copyName()).toBe('Copy Webhook URL');
  });

  it('uses translated labels', () => {
    const { internals } = setup({ labels: { copy: 'Copier' } });
    expect(internals.copyName()).toBe('Copier Webhook URL');
  });

  it('adds no description while nothing went wrong', () => {
    const { internals } = setup();
    expect(internals.message()).toBeNull();
    expect(internals.describedBy()).toBeNull();
  });

  it('selects the whole value on focus', () => {
    const select = vi.fn();
    setup().internals.selectAll({ target: { select } } as unknown as Event);
    expect(select).toHaveBeenCalledTimes(1);
  });
});

describe('CopyFieldComponent copy', () => {
  it('copies the value, reports it once and confirms for a moment', () => {
    const { internals, clipboardCopy, announce, copied } = setup();
    internals.copy();
    expect(clipboardCopy).toHaveBeenCalledWith(URL);
    expect(internals.justCopied()).toBe(true);
    expect(copied).toHaveBeenCalledTimes(1);
    expect(announce.mock.calls).toEqual([['Copied to clipboard.', 'polite']]);
    vi.advanceTimersByTime(COPIED_RESET_MS - 1);
    expect(internals.justCopied()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(internals.justCopied()).toBe(false);
  });

  it('restarts the confirmation when copied again before it ends', () => {
    const { internals, announce, copied } = setup();
    internals.copy();
    vi.advanceTimersByTime(1000);
    internals.copy();
    vi.advanceTimersByTime(COPIED_RESET_MS - 1);
    expect(internals.justCopied()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(internals.justCopied()).toBe(false);
    expect(copied).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenCalledTimes(2);
  });

  it('announces the translated confirmation', () => {
    const { internals, announce } = setup({ labels: { copied: 'Copié.' } });
    internals.copy();
    expect(announce).toHaveBeenLastCalledWith('Copié.', 'polite');
  });

  it('copies nothing and confirms nothing while the value is empty', () => {
    const { internals, clipboardCopy, announce, copied } = setup({ value: '' });
    expect(internals.empty()).toBe(true);
    internals.copy();
    expect(clipboardCopy).not.toHaveBeenCalled();
    expect(copied).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
    expect(internals.justCopied()).toBe(false);
    expect(internals.message()).toBeNull();
  });
});

describe('CopyFieldComponent copy failure', () => {
  it('says how to copy by hand when the copy is refused, and confirms nothing', () => {
    const { internals, announce, copied } = setup({}, vi.fn().mockReturnValue(false));
    internals.copy();
    expect(internals.justCopied()).toBe(false);
    expect(copied).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
    expect(internals.describedBy()).toBe(internals.messageId);
    vi.advanceTimersByTime(60_000);
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
  });

  it('uses the translated failure message', () => {
    const { internals } = setup(
      { labels: { copyFailed: 'Copie impossible.' } },
      vi.fn().mockReturnValue(false),
    );
    internals.copy();
    expect(internals.message()).toBe('Copie impossible.');
  });

  it('drops the message on the next success', () => {
    const clipboardCopy = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const { internals, copied } = setup({}, clipboardCopy);
    internals.copy();
    expect(internals.message()).not.toBeNull();
    internals.copy();
    expect(internals.message()).toBeNull();
    expect(internals.describedBy()).toBeNull();
    expect(internals.justCopied()).toBe(true);
    expect(copied).toHaveBeenCalledTimes(1);
  });

  it('withdraws a running confirmation when the next copy fails', () => {
    const clipboardCopy = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
    const { internals } = setup({}, clipboardCopy);
    internals.copy();
    expect(internals.justCopied()).toBe(true);
    internals.copy();
    expect(internals.justCopied()).toBe(false);
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
  });
});
