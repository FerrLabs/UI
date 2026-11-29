import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { Injector, runInInjectionContext, type InputSignalWithTransform } from '@angular/core';
import { SIGNAL } from '@angular/core/primitives/signals';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CodeComponent } from './code.component';

type InputNode<W> = { applyValueToInputSignal(node: unknown, value: W): void };

function setInput<T, W>(input: InputSignalWithTransform<T, W>, value: W): void {
  const node = (input as unknown as Record<symbol, InputNode<W>>)[SIGNAL];
  node.applyValueToInputSignal(node, value);
}

class CodeProbe extends CodeComponent {
  get rendered() {
    return this.html();
  }
  get languageLabel() {
    return this.label();
  }
  get isCopied() {
    return this.copied();
  }
  get shown() {
    return { collapsed: this.collapsed(), hidden: this.hiddenLines(), toggle: this.toggleLabel() };
  }
  get gutterText() {
    return this.gutter();
  }
  get region() {
    return this.regionName();
  }
  get isWrapped() {
    return this.wrapped();
  }
  flip() {
    this.toggleExpanded();
  }
  flipWrap() {
    this.toggleWrap();
  }
  press() {
    return this.copy();
  }
}

function create(code: string, language: string | undefined, view: unknown): CodeProbe {
  const injector = Injector.create({
    providers: [{ provide: DOCUMENT, useValue: { defaultView: view } }],
  });
  const component = runInInjectionContext(injector, () => new CodeProbe());
  setInput(component.code, code);
  setInput(component.language, language);
  return component;
}

const viewWith = (clipboard: unknown) => ({ navigator: { clipboard } });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CodeComponent rendering', () => {
  it('highlights by language', () => {
    const code = create('const a = 1;', 'ts', null);
    expect(code.rendered).toContain('<span class="token keyword">const</span>');
  });

  it('escapes the code when the language is missing or unknown', () => {
    expect(create('<b>', undefined, null).rendered).toBe('&lt;b&gt;');
    expect(create('<b>', 'nope', null).rendered).toBe('&lt;b&gt;');
  });

  it('labels the block with the trimmed language, or text', () => {
    expect(create('x', ' ts ', null).languageLabel).toBe('ts');
    expect(create('x', undefined, null).languageLabel).toBe('text');
    expect(create('x', '   ', null).languageLabel).toBe('text');
  });
});

describe('CodeComponent copy', () => {
  it('writes the raw code to the clipboard and flags copied', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const code = create('<b>raw</b>', 'html', viewWith({ writeText }));
    await code.press();
    expect(writeText).toHaveBeenCalledExactlyOnceWith('<b>raw</b>');
    expect(code.isCopied).toBe(true);
  });

  it('resets the copied flag after the timeout', async () => {
    const code = create('x', 'ts', viewWith({ writeText: () => Promise.resolve() }));
    await code.press();
    vi.advanceTimersByTime(1599);
    expect(code.isCopied).toBe(true);
    vi.advanceTimersByTime(1);
    expect(code.isCopied).toBe(false);
  });

  it('restarts the timeout when copying again', async () => {
    const code = create('x', 'ts', viewWith({ writeText: () => Promise.resolve() }));
    await code.press();
    vi.advanceTimersByTime(1000);
    await code.press();
    vi.advanceTimersByTime(1000);
    expect(code.isCopied).toBe(true);
    vi.advanceTimersByTime(600);
    expect(code.isCopied).toBe(false);
  });

  it('stays quiet when the clipboard rejects', async () => {
    const code = create('x', 'ts', viewWith({ writeText: () => Promise.reject(new Error('no')) }));
    await expect(code.press()).resolves.toBeUndefined();
    expect(code.isCopied).toBe(false);
  });

  it.each([
    ['no clipboard api', viewWith(undefined)],
    ['no window', null],
  ])('does nothing with %s', async (_name, view) => {
    const code = create('x', 'ts', view);
    await code.press();
    expect(code.isCopied).toBe(false);
  });

  it('cancels the reset timer on destroy', async () => {
    const code = create('x', 'ts', viewWith({ writeText: () => Promise.resolve() }));
    await code.press();
    code.ngOnDestroy();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('CodeComponent collapse', () => {
  const lines = (n: number) => Array.from({ length: n }, (_, i) => `l${i + 1}`).join('\n');

  it('stays expanded without maxLines or under the limit', () => {
    const code = create(lines(10), undefined, null);
    expect(code.shown.collapsed).toBe(false);
    setInput(code.maxLines, 10);
    expect(code.shown).toMatchObject({ collapsed: false, hidden: 0 });
  });

  it('collapses above the limit, names the count and renders only the head', () => {
    const code = create(lines(3000), undefined, null);
    setInput(code.maxLines, 20);
    expect(code.shown).toEqual({ collapsed: true, hidden: 2980, toggle: 'Show 2980 more lines' });
    expect(code.rendered).toBe(lines(20));
  });

  it('uses the singular for one hidden line', () => {
    const code = create(lines(3), undefined, null);
    setInput(code.maxLines, 2);
    expect(code.shown.toggle).toBe('Show 1 more line');
  });

  it('expands and collapses again, copy gives the full text either way', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const code = create(lines(30), undefined, viewWith({ writeText }));
    setInput(code.maxLines, 5);
    await code.press();
    expect(writeText).toHaveBeenLastCalledWith(lines(30));
    code.flip();
    expect(code.shown).toMatchObject({ collapsed: false, toggle: 'Show fewer lines' });
    expect(code.rendered).toBe(lines(30));
    code.flip();
    expect(code.shown.collapsed).toBe(true);
  });

  it.each([0, -3, Number.NaN, Number.POSITIVE_INFINITY])('ignores an invalid maxLines %s', (n) => {
    const code = create(lines(50), undefined, null);
    setInput(code.maxLines, n);
    expect(code.shown.collapsed).toBe(false);
  });
});

describe('CodeComponent options', () => {
  it('numbers only the visible lines', () => {
    const code = create('a\nb\nc\nd', undefined, null);
    expect(code.gutterText).toBe('');
    setInput(code.lineNumbers, true);
    expect(code.gutterText).toBe('1\n2\n3\n4');
    setInput(code.maxLines, 2);
    expect(code.gutterText).toBe('1\n2');
  });

  it('seeds wrap from the input and toggles per block', () => {
    const a = create('x', undefined, null);
    const b = create('x', undefined, null);
    setInput(a.wrap, true);
    expect(a.isWrapped).toBe(true);
    a.flipWrap();
    expect(a.isWrapped).toBe(false);
    expect(b.isWrapped).toBe(false);
  });

  it('renders ANSI as safe spans and copies stripped text', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const code = create('\u001b[31m<b>err\u001b[0m', undefined, viewWith({ writeText }));
    setInput(code.format, 'ansi');
    expect(code.rendered).toBe('<span class="flr-ansi-deleted">&lt;b&gt;err</span>');
    await code.press();
    expect(writeText).toHaveBeenCalledExactlyOnceWith('<b>err');
  });

  it('does not highlight without a language', () => {
    expect(create('const a = 1;', undefined, null).rendered).toBe('const a = 1;');
  });

  it('names the region by variant', () => {
    const code = create('x', 'ts', null);
    expect(code.region).toBe('ts code');
    setInput(code.variant, 'output');
    expect(code.region).toBe('Tool output');
  });

  it('follows a live append by recomputing from the new text', () => {
    const code = create('a', undefined, null);
    setInput(code.code, 'a\nb');
    expect(code.rendered).toBe('a\nb');
  });
});
