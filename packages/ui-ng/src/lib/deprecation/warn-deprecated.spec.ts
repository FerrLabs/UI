import '@angular/compiler';
import { type InputSignalWithTransform, ɵSIGNAL } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComparisonTableComponent } from '../comparison-table/comparison-table.component';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { ProjectSwitcherComponent } from '../project-switcher/project-switcher.component';
import { createComponent } from '../testing/component-harness';
import { deprecatedInput, warnDeprecated } from './warn-deprecated';

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('warnDeprecated', () => {
  it('warns once per key and names the package', () => {
    warnDeprecated('spec.once', 'first');
    warnDeprecated('spec.once', 'second');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('[@ferrlabs/ui-ng] first');
  });

  it('keeps separate keys apart', () => {
    warnDeprecated('spec.a', 'a');
    warnDeprecated('spec.b', 'b');
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe('deprecatedInput', () => {
  it('passes the value through and stays silent for empty values', () => {
    const transform = deprecatedInput<string | null>('spec.input', 'gone soon');
    expect(transform(null)).toBeNull();
    expect(transform('')).toBe('');
    expect(warn).not.toHaveBeenCalled();
    expect(transform('Agents')).toBe('Agents');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

interface InputNode {
  transformFn?: (value: unknown) => unknown;
  applyValueToInputSignal(node: InputNode, value: unknown): void;
}

function bind(input: InputSignalWithTransform<unknown, unknown>, value: unknown): void {
  const node = (input as unknown as Record<symbol, InputNode>)[ɵSIGNAL];
  node.applyValueToInputSignal(node, node.transformFn ? node.transformFn(value) : value);
}

describe('deprecated eyebrow inputs', () => {
  it.each([
    ['flr-page-header eyebrow', () => createComponent(PageHeaderComponent).eyebrow],
    ['flr-comparison-table eyebrow', () => createComponent(ComparisonTableComponent).eyebrow],
    [
      'flr-project-switcher triggerEyebrow',
      () => createComponent(ProjectSwitcherComponent).triggerEyebrow,
    ],
  ] as const)('%s warns once when bound and never when left unset', (_name, create) => {
    const input = create() as InputSignalWithTransform<unknown, unknown>;
    expect(input()).toBeFalsy();
    bind(input, null);
    expect(warn).not.toHaveBeenCalled();

    bind(input, 'Workspace');
    bind(create() as InputSignalWithTransform<unknown, unknown>, 'Again');

    expect(input()).toBe('Workspace');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('deprecated');
  });
});
