import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { IconMarkupDirective } from './icon-markup.directive';

const SVG = '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>';

function setup(markup: string | undefined) {
  const svg = { tagName: 'svg' };
  const template = { innerHTML: '', content: { querySelector: vi.fn(() => svg) } };
  const document = { createElement: vi.fn(() => template) };
  const host = { textContent: 'stale', appendChild: vi.fn() };
  const directive = createComponent(
    IconMarkupDirective,
    { flrIconMarkup: markup },
    { host, providers: [{ provide: DOCUMENT, useValue: document }] },
  );
  flushEffects(directive);
  return { directive, document, template, host, svg };
}

describe('IconMarkupDirective', () => {
  it('renders trusted markup through the injected document', () => {
    const { document, template, host, svg } = setup(SVG);
    expect(document.createElement).toHaveBeenCalledWith('template');
    expect(template.innerHTML).toBe(SVG);
    expect(host.textContent).toBe('');
    expect(host.appendChild).toHaveBeenCalledWith(svg);
  });

  it.each([
    ['script element', '<svg><script>alert(1)</script></svg>'],
    ['event handler', '<svg onload="alert(1)"></svg>'],
    ['plain text', 'x'],
    ['undefined', undefined],
  ])('clears the host and never parses %s', (_name, markup) => {
    const { document, host } = setup(markup);
    expect(document.createElement).not.toHaveBeenCalled();
    expect(host.textContent).toBe('');
    expect(host.appendChild).not.toHaveBeenCalled();
  });
});
