import '@angular/compiler';
import { DOCUMENT } from '@angular/common';
import { describe, expect, it, vi } from 'vitest';
import { createComponent, flushEffects } from '../testing/component-harness';
import { IconMarkupDirective } from './icon-markup.directive';

const SVG = '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>';

function setup(markup: string | undefined) {
  const svg = { tagName: 'svg' };
  const template = { innerHTML: '', content: { firstElementChild: svg } };
  const document = { createElement: vi.fn(() => template) };
  const replaceChildren = vi.fn();
  const directive = createComponent(
    IconMarkupDirective,
    { flrIconMarkup: markup },
    { host: { replaceChildren }, providers: [{ provide: DOCUMENT, useValue: document }] },
  );
  flushEffects(directive);
  return { directive, document, template, replaceChildren, svg };
}

describe('IconMarkupDirective', () => {
  it('renders trusted markup through the injected document', () => {
    const { document, template, replaceChildren, svg } = setup(SVG);
    expect(document.createElement).toHaveBeenCalledWith('template');
    expect(template.innerHTML).toBe(SVG);
    expect(replaceChildren).toHaveBeenCalledWith(svg);
  });

  it.each([
    ['script element', '<svg><script>alert(1)</script></svg>'],
    ['event handler', '<svg onload="alert(1)"></svg>'],
    ['plain text', 'x'],
    ['undefined', undefined],
  ])('clears the host and never parses %s', (_name, markup) => {
    const { document, replaceChildren } = setup(markup);
    expect(document.createElement).not.toHaveBeenCalled();
    expect(replaceChildren).toHaveBeenCalledWith();
  });
});
