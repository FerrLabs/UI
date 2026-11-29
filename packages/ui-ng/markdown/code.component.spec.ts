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
  get chrome() {
    return {
      header: this.headerLabel(),
      copyText: this.copyText(),
      copyAria: this.copyAriaLabel(),
      announcement: this.announcement(),
      wrap: this.resolvedLabels().wrap,
    };
  }
  get failed() {
    return this.copyFailed();
  }
  get isEmpty() {
    return this.empty();
  }
  get gutterMinWidth() {
    return this.gutterWidth();
  }
  get isScrollable() {
    return this.scrollable();
  }
  measureBody(el: HTMLElement) {
    this.measure(el);
  }
  get lineCount() {
    return this.totalLines();
  }
  scrollSync(el: HTMLElement) {
    this.syncScroll(el);
  }
  scrolled(el: HTMLElement) {
    this.onScroll({ target: el } as unknown as Event);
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

interface FakeScroller {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

const scroller = (init: Partial<FakeScroller> = {}): FakeScroller & HTMLElement =>
  ({ scrollTop: 0, scrollHeight: 1000, clientHeight: 200, ...init }) as FakeScroller & HTMLElement;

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
    expect(code.chrome).toMatchObject({ copyText: 'Copy failed', announcement: 'Copy failed' });
  });

  it('clears the failure after the timeout', async () => {
    const code = create('x', 'ts', viewWith({ writeText: () => Promise.reject(new Error('no')) }));
    await code.press();
    vi.advanceTimersByTime(1600);
    expect(code.failed).toBe(false);
    expect(code.chrome.copyText).toBe('Copy');
  });

  it('keeps a stable button name and announces through the live region', async () => {
    const code = create('x', undefined, viewWith({ writeText: () => Promise.resolve() }));
    setInput(code.variant, 'output');
    expect(code.chrome.copyAria).toBe('Copy output');
    await code.press();
    expect(code.chrome).toMatchObject({
      copyText: 'Copied',
      copyAria: 'Copy output',
      announcement: 'Copied to clipboard',
    });
  });

  it.each([
    ['no clipboard api', viewWith(undefined)],
    ['no window', null],
  ])('reports a failure with %s', async (_name, view) => {
    const code = create('x', 'ts', view);
    await code.press();
    expect(code.isCopied).toBe(false);
    expect(code.failed).toBe(true);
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

  it('ignores one trailing newline for count, gutter and limit', () => {
    const code = create('a\nb\nc\n', undefined, null);
    setInput(code.lineNumbers, true);
    setInput(code.maxLines, 3);
    expect(code.lineCount).toBe(3);
    expect(code.gutterText).toBe('1\n2\n3');
    expect(code.shown.hidden).toBe(0);
    setInput(code.code, 'a\nb\nc\n\n');
    expect(code.lineCount).toBe(4);
    expect(code.shown.hidden).toBe(1);
  });

  it('keeps a lone newline as one line', () => {
    expect(create('\n', undefined, null).lineCount).toBe(1);
  });

  it('keeps the gutter at least 3ch wide', () => {
    const code = create('a\nb', undefined, null);
    expect(code.gutterMinWidth).toBe('3ch');
    setInput(code.code, Array.from({ length: 1000 }, () => 'x').join('\n'));
    expect(code.gutterMinWidth).toBe('4ch');
  });

  it('ignores wrap while lines are numbered', () => {
    const code = create('x', undefined, null);
    setInput(code.wrap, true);
    setInput(code.lineNumbers, true);
    expect(code.isWrapped).toBe(false);
  });

  it('flags the empty output variant only', () => {
    const code = create('', undefined, null);
    expect(code.isEmpty).toBe(false);
    setInput(code.variant, 'output');
    expect(code.isEmpty).toBe(true);
    setInput(code.code, 'x');
    expect(code.isEmpty).toBe(false);
  });

  it('is a scrollable region only when the body overflows', () => {
    const code = create('x', undefined, null);
    code.measureBody({
      scrollHeight: 100,
      clientHeight: 100,
      scrollWidth: 50,
      clientWidth: 50,
    } as HTMLElement);
    expect(code.isScrollable).toBe(false);
    code.measureBody({
      scrollHeight: 300,
      clientHeight: 100,
      scrollWidth: 50,
      clientWidth: 50,
    } as HTMLElement);
    expect(code.isScrollable).toBe(true);
    code.measureBody({
      scrollHeight: 100,
      clientHeight: 100,
      scrollWidth: 90,
      clientWidth: 50,
    } as HTMLElement);
    expect(code.isScrollable).toBe(true);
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

describe('CodeComponent labels', () => {
  const lines = (n: number) => Array.from({ length: n }, (_, i) => `l${i + 1}`).join('\n');

  const german = {
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyCode: 'Code kopieren',
    copyOutput: 'Ausgabe kopieren',
    copyFailed: 'Kopieren fehlgeschlagen',
    empty: 'Keine Ausgabe',
    copiedToClipboard: 'In die Zwischenablage kopiert',
    output: 'Ausgabe',
    wrap: 'Umbrechen',
    outputRegion: 'Werkzeugausgabe',
    codeRegion: (language: string) => `${language}-Code`,
    showMore: (count: number) => `${count} weitere Zeilen anzeigen`,
    showFewer: 'Weniger Zeilen anzeigen',
  };

  it('keeps the English defaults', () => {
    const code = create(lines(5), 'ts', null);
    setInput(code.maxLines, 2);
    expect(code.chrome).toEqual({
      header: 'ts',
      copyText: 'Copy',
      copyAria: 'Copy code',
      announcement: '',
      wrap: 'Wrap',
    });
    expect(code.region).toBe('ts code');
  });

  it('prefers the name input for the region', () => {
    const code = create('x', undefined, null);
    setInput(code.name, ' Bash output, step 3 ');
    expect(code.region).toBe('Bash output, step 3');
  });

  it('overrides every string, aria labels included', async () => {
    const code = create(lines(5), 'ts', viewWith({ writeText: () => Promise.resolve() }));
    setInput(code.labels, german);
    setInput(code.maxLines, 2);
    expect(code.chrome).toEqual({
      header: 'ts',
      copyText: 'Kopieren',
      copyAria: 'Code kopieren',
      announcement: '',
      wrap: 'Umbrechen',
    });
    expect(code.region).toBe('ts-Code');
    expect(code.shown.toggle).toBe('3 weitere Zeilen anzeigen');
    code.flip();
    expect(code.shown.toggle).toBe('Weniger Zeilen anzeigen');
    await code.press();
    expect(code.chrome).toMatchObject({
      copyText: 'Kopiert',
      copyAria: 'Code kopieren',
      announcement: 'In die Zwischenablage kopiert',
    });
    setInput(code.variant, 'output');
    expect(code.chrome.header).toBe('Ausgabe');
    expect(code.region).toBe('Werkzeugausgabe');
  });

  it('overrides only the supplied labels', () => {
    const code = create('x', undefined, null);
    setInput(code.labels, { wrap: 'Umbrechen' });
    expect(code.chrome.wrap).toBe('Umbrechen');
    expect(code.chrome.copyText).toBe('Copy');
  });
});

describe('CodeComponent scroll following', () => {
  it('stays at the top on first render of overflowing content', () => {
    const code = create('a\nb', undefined, null);
    const el = scroller();
    code.scrollSync(el);
    expect(el.scrollTop).toBe(0);
  });

  it('keeps the position when expanding', () => {
    const code = create('a\nb\nc\nd', undefined, null);
    setInput(code.maxLines, 2);
    const el = scroller({ scrollTop: 120 });
    code.scrollSync(el);
    code.scrolled(el);
    code.flip();
    el.scrollHeight = 2000;
    code.scrollSync(el);
    expect(el.scrollTop).toBe(120);
  });

  it('follows an append while at the bottom', () => {
    const code = create('a', undefined, null);
    const el = scroller({ scrollHeight: 200 });
    code.scrollSync(el);
    setInput(code.code, 'a\nb');
    el.scrollHeight = 400;
    code.scrollSync(el);
    expect(el.scrollTop).toBe(400);
  });

  it('does not follow an append while scrolled up', () => {
    const code = create('a', undefined, null);
    const el = scroller({ scrollTop: 300, scrollHeight: 500 });
    code.scrollSync(el);
    el.scrollTop = 100;
    code.scrolled(el);
    setInput(code.code, 'a\nb');
    el.scrollHeight = 700;
    code.scrollSync(el);
    expect(el.scrollTop).toBe(100);
  });

  it('resumes following once the reader returns to the bottom', () => {
    const code = create('a', undefined, null);
    const el = scroller({ scrollTop: 0 });
    code.scrollSync(el);
    el.scrollTop = 800;
    code.scrolled(el);
    setInput(code.code, 'a\nb');
    el.scrollHeight = 1400;
    code.scrollSync(el);
    expect(el.scrollTop).toBe(1400);
  });
});

describe('CodeComponent ansi line consistency', () => {
  const rendered = (code: CodeProbe) => code.rendered.split('\n').length;

  it('counts, slices and renders the same lines with an unterminated OSC', () => {
    const text = 'one\n\u001b]0;title\ntwo\nthree\nfour';
    const code = create(text, undefined, null);
    setInput(code.format, 'ansi');
    expect(code.lineCount).toBe(5);
    setInput(code.maxLines, 3);
    expect(code.shown.hidden).toBe(2);
    expect(rendered(code)).toBe(3);
    expect(code.rendered).toBe('one\n\ntwo');
  });

  it('still swallows a terminated OSC', () => {
    const code = create('a\u001b]0;t\u0007b\nc', undefined, null);
    setInput(code.format, 'ansi');
    expect(code.rendered).toBe('ab\nc');
  });
});
