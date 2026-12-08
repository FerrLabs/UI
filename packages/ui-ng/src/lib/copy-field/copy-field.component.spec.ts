import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import type { Signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  announcement: Signal<string>;
  messageId: string;
  copy(): Promise<void>;
  selectAll(event: Event): void;
}

const ANNOUNCE_MS = 100;
const COPIED_RESET_MS = 1600;
const URL = 'https://api.example.test/webhooks/sonarqube/4f9a1c77d2';

function setup(inputs: Record<string, unknown> = {}, clipboard: unknown = undefined) {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const document = {
    defaultView: { navigator: { clipboard: clipboard === undefined ? { writeText } : clipboard } },
  };
  const component = createComponent(
    CopyFieldComponent,
    { value: URL, ariaLabel: 'Webhook URL', labels: {}, ...inputs },
    { providers: [{ provide: DOCUMENT, useValue: document }] },
  );
  const copied = vi.fn();
  component.copied.subscribe(copied);
  return { internals: component as unknown as Internals, writeText, copied };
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
  it('copies the value, reports it once and confirms for a moment', async () => {
    const { internals, writeText, copied } = setup();
    await internals.copy();
    expect(writeText).toHaveBeenCalledWith(URL);
    expect(internals.justCopied()).toBe(true);
    expect(copied).toHaveBeenCalledTimes(1);
    expect(internals.announcement()).toBe('');
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
    vi.advanceTimersByTime(COPIED_RESET_MS - ANNOUNCE_MS - 1);
    expect(internals.justCopied()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(internals.justCopied()).toBe(false);
  });

  it('restarts the confirmation when copied again before it ends', async () => {
    const { internals, copied } = setup();
    await internals.copy();
    vi.advanceTimersByTime(1000);
    await internals.copy();
    vi.advanceTimersByTime(COPIED_RESET_MS - 1);
    expect(internals.justCopied()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(internals.justCopied()).toBe(false);
    expect(copied).toHaveBeenCalledTimes(2);
  });

  it('empties the live region before each confirmation so a repeat is announced', async () => {
    const { internals } = setup();
    await internals.copy();
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
    await internals.copy();
    expect(internals.announcement()).toBe('');
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copied to clipboard.');
  });

  it('announces the translated confirmation', async () => {
    const { internals } = setup({ labels: { copied: 'Copié.' } });
    await internals.copy();
    vi.advanceTimersByTime(ANNOUNCE_MS);
    expect(internals.announcement()).toBe('Copié.');
  });

  it('copies nothing and confirms nothing while the value is empty', async () => {
    const { internals, writeText, copied } = setup({ value: '' });
    expect(internals.empty()).toBe(true);
    await internals.copy();
    expect(writeText).not.toHaveBeenCalled();
    expect(copied).not.toHaveBeenCalled();
    expect(internals.justCopied()).toBe(false);
    expect(internals.message()).toBeNull();
  });
});

describe('CopyFieldComponent copy failure', () => {
  it('says how to copy by hand when the clipboard refuses, and confirms nothing', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const { internals, copied } = setup({}, { writeText });
    await internals.copy();
    expect(internals.justCopied()).toBe(false);
    expect(copied).not.toHaveBeenCalled();
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
    expect(internals.describedBy()).toBe(internals.messageId);
    vi.advanceTimersByTime(60_000);
    expect(internals.announcement()).toBe('');
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
  });

  it('fails the same way without a clipboard', async () => {
    const { internals, copied } = setup({ labels: { copyFailed: 'Copie impossible.' } }, null);
    await internals.copy();
    expect(copied).not.toHaveBeenCalled();
    expect(internals.message()).toBe('Copie impossible.');
  });

  it('drops the message on the next success', async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValue(undefined);
    const { internals, copied } = setup({}, { writeText });
    await internals.copy();
    expect(internals.message()).not.toBeNull();
    await internals.copy();
    expect(internals.message()).toBeNull();
    expect(internals.describedBy()).toBeNull();
    expect(internals.justCopied()).toBe(true);
    expect(copied).toHaveBeenCalledTimes(1);
  });

  it('withdraws a running confirmation when the next copy fails', async () => {
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValue(new Error('denied'));
    const { internals } = setup({}, { writeText });
    await internals.copy();
    expect(internals.justCopied()).toBe(true);
    await internals.copy();
    expect(internals.justCopied()).toBe(false);
    expect(internals.message()).toBe(DEFAULT_COPY_FIELD_LABELS.copyFailed);
  });
});
