import { Directive, ElementRef, inject, input } from '@angular/core';
import type { FocusableOption } from '@angular/cdk/a11y';
import { rememberLocale } from '../site-chrome/locale-preference';
import type { SiteLocale } from '../site-chrome/site-chrome.model';

@Directive({
  selector: 'a[flrSiteLocaleLink]',
  host: {
    '[attr.data-lang]': 'locale()',
    '(click)': 'remember()',
    '(auxclick)': 'rememberMiddleClick($event)',
  },
})
export class SiteLocaleLinkDirective implements FocusableOption {
  readonly endonym = input.required<string>({ alias: 'flrSiteLocaleLink' });
  readonly locale = input.required<SiteLocale>();

  private readonly host = inject<ElementRef<HTMLAnchorElement>>(ElementRef);

  focus(): void {
    this.host.nativeElement.focus();
  }

  getLabel(): string {
    return this.endonym();
  }

  protected remember(): void {
    rememberLocale(this.locale());
  }

  protected rememberMiddleClick(event: MouseEvent): void {
    if (event.button === 1) this.remember();
  }
}
