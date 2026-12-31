import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { parseTrustedIcon } from './icon-markup';

@Directive({ selector: '[flrIconMarkup]' })
export class IconMarkupDirective {
  readonly flrIconMarkup = input<string | undefined>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);

  constructor() {
    effect(() => {
      const icon = parseTrustedIcon(this.flrIconMarkup(), (markup) => this.parse(markup));
      const host = this.host.nativeElement;
      host.textContent = '';
      if (icon) host.appendChild(icon);
    });
  }

  private parse(markup: string): Element | null {
    const template = this.document.createElement('template');
    // nosemgrep: insecure-document-method, insecure-innerhtml
    template.innerHTML = markup;
    return template.content.querySelector('svg');
  }
}
