import { LocationStrategy } from '@angular/common';
import { booleanAttribute, Directive, DOCUMENT, ElementRef, inject, input } from '@angular/core';
import type { FocusableOption } from '@angular/cdk/a11y';
import { rememberLocale } from '../site-chrome/locale-preference';
import type { SiteLocale } from '../site-chrome/site-chrome.model';
import { appUrl, isPlainPrimaryClick, SITE_LOCALE_NAVIGATE } from './site-locale-navigation';

@Directive({
  selector: 'a[flrSiteLocaleLink]',
  host: {
    '[attr.data-lang]': 'locale()',
    '(click)': 'choose($event)',
    '(auxclick)': 'rememberMiddleClick($event)',
  },
})
export class SiteLocaleLinkDirective implements FocusableOption {
  readonly endonym = input.required<string>({ alias: 'flrSiteLocaleLink' });
  readonly locale = input.required<SiteLocale>();
  readonly pageLoad = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLAnchorElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly navigate = inject(SITE_LOCALE_NAVIGATE, { optional: true });
  private readonly locationStrategy = inject(LocationStrategy, { optional: true });

  focus(): void {
    this.host.nativeElement.focus();
  }

  getLabel(): string {
    return this.endonym();
  }

  protected choose(event: MouseEvent): void {
    this.remember();
    if (!this.navigate || this.pageLoad() || !isPlainPrimaryClick(event)) return;
    const link = this.host.nativeElement;
    const url = appUrl(link, this.document, this.locationStrategy?.getBaseHref());
    if (url === null) return;
    event.preventDefault();
    const href = link.href;
    this.navigate(url).catch(() => this.document.location.assign(href));
  }

  protected remember(): void {
    rememberLocale(this.locale());
  }

  protected rememberMiddleClick(event: MouseEvent): void {
    if (event.button === 1) this.remember();
  }
}
