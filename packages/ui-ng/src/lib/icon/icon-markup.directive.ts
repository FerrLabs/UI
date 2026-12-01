import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { parseTrustedIcon } from './icon-markup';

@Directive({ selector: '[flrIconMarkup]' })
export class IconMarkupDirective {
  readonly flrIconMarkup = input<string | undefined>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      const icon = parseTrustedIcon(this.flrIconMarkup(), new DOMParser());
      this.host.nativeElement.replaceChildren(...(icon ? [icon] : []));
    });
  }
}
