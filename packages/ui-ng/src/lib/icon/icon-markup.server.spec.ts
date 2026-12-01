import '@angular/compiler';
import { Component, Input, type Type } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { describe, expect, it } from 'vitest';
import { IconMarkupDirective } from './icon-markup.directive';

const signalInput = Input as (options: object) => PropertyDecorator;
signalInput({ isSignal: true, alias: 'flrIconMarkup', required: false, transform: undefined })(
  IconMarkupDirective.prototype,
  'flrIconMarkup',
);

const SVG = '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>';

function hostComponent(markup: string): Type<unknown> {
  @Component({
    selector: 'flr-icon-host',
    imports: [IconMarkupDirective],
    template: `<span class="icon" [flrIconMarkup]="markup"></span>`,
  })
  class Root {
    readonly markup = markup;
  }
  return Root;
}

function render(markup: string): Promise<string> {
  const root = hostComponent(markup);
  return renderApplication(
    (context) => bootstrapApplication(root, { providers: [provideServerRendering()] }, context),
    { document: '<html><body><flr-icon-host></flr-icon-host></body></html>' },
  );
}

describe('IconMarkupDirective on the server', () => {
  it('renders the svg into the server html', async () => {
    const html = await render(SVG);
    expect(html).toContain(
      '<span class="icon"><svg viewBox="0 0 24 24"><path d="M0 0"></path></svg></span>',
    );
  });

  it('renders markup padded with whitespace', async () => {
    const html = await render(`\n  ${SVG}\n`);
    expect(html).toContain('<span class="icon"><svg viewBox="0 0 24 24">');
  });

  it('renders nested svg elements', async () => {
    const html = await render('<svg><g><circle r="1"/></g></svg>');
    expect(html).toContain('<svg><g><circle r="1"></circle></g></svg>');
  });

  it.each([
    ['script element', '<svg><script>alert(1)</script></svg>'],
    ['event handler', '<svg onload="alert(1)"></svg>'],
    ['plain text', 'x'],
  ])('renders an empty host for %s', async (_name, markup) => {
    const html = await render(markup);
    expect(html).toContain('<span class="icon"></span>');
  });
});
