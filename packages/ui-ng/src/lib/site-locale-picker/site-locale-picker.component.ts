import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { OverlayModule, type ConnectedPosition } from '@angular/cdk/overlay';
import { GLYPHS } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { localeEntry, type SiteLocale } from '../site-chrome/site-chrome.model';
import { SiteLocaleLinkDirective } from './site-locale-link.directive';
import type { SiteLocaleOption } from './site-locale-option';

const POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -6 },
];

let nextPanelId = 0;

@Component({
  selector: 'flr-site-locale-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../overlay/cdk-overlay.css'],
  imports: [OverlayModule, SiteLocaleLinkDirective, IconMarkupDirective],
  template: `
    <button
      #trigger
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      type="button"
      class="flr-locale-picker__trigger"
      translate="no"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? panelId : null"
      [attr.aria-label]="triggerLabel()"
      [attr.title]="triggerLabel()"
      (click)="open.set(!open())"
    >
      <span class="flr-locale-picker__icon" aria-hidden="true" [flrIconMarkup]="icon"></span>
    </button>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      (backdropClick)="open.set(false)"
      (attach)="focusCurrent()"
      (detach)="onDetach()"
      (overlayKeydown)="onKeydown($event)"
    >
      <ul class="flr-locale-picker__panel" role="list" translate="no" [id]="panelId">
        @for (option of options(); track option.code) {
          <li>
            @if (option.unavailable) {
              <span class="flr-locale-picker__option is-unavailable" aria-disabled="true">
                <span class="flr-locale-picker__endonym">
                  <span [attr.lang]="option.code">{{ option.endonym }}</span>
                  <span class="flr-locale-picker__note">{{ unavailableText() }}</span>
                </span>
                <span class="flr-locale-picker__code">{{ option.code }}</span>
              </span>
            } @else {
              <a
                [flrSiteLocaleLink]="option.endonym"
                [locale]="option.code"
                [pageLoad]="pageLoad()"
                class="flr-locale-picker__option"
                [class.is-current]="option.code === current()"
                [href]="option.href"
                [attr.hreflang]="option.code"
                [attr.lang]="option.code"
                [attr.aria-current]="option.code === current() ? 'true' : null"
                (click)="open.set(false)"
              >
                <span class="flr-locale-picker__endonym" [attr.lang]="option.code">{{
                  option.endonym
                }}</span>
                <span class="flr-locale-picker__code">{{ option.code }}</span>
                <svg
                  class="flr-locale-picker__check"
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m2.5 6.25 2.4 2.4 4.6-5" />
                </svg>
              </a>
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
  styles: `
    flr-site-locale-picker {
      display: inline-flex;
    }
    .flr-locale-picker__trigger {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-width: 44px;
      min-height: 44px;
      padding: 0;
      border: 0;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      background: transparent;
      color: var(--color-ink-2, #475569);
      cursor: pointer;
      transition:
        background 180ms,
        color 180ms;
    }
    .flr-locale-picker__trigger:hover,
    .flr-locale-picker__trigger[aria-expanded='true'] {
      background: var(--color-paper-2, rgba(30, 41, 59, 0.04));
      color: var(--color-ink, #1e293b);
    }
    .flr-locale-picker__trigger:focus-visible,
    .flr-locale-picker__option:focus-visible {
      outline: 2px solid var(--accent, #1e293b);
      outline-offset: 2px;
    }
    .flr-locale-picker__icon {
      display: inline-flex;
      line-height: 0;
    }
    .flr-locale-picker__icon svg {
      display: block;
      width: 20px;
      height: 20px;
    }
    .flr-locale-picker__panel {
      list-style: none;
      margin: 0;
      min-width: 200px;
      padding: 6px;
      background: var(--color-card, #ffffff);
      border: 1px solid var(--color-card-rule, rgba(30, 41, 59, 0.1));
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      box-shadow: var(
        --shadow-overlay,
        0 8px 24px color-mix(in srgb, var(--color-shadow, #0f172a) 14%, transparent)
      );
    }
    .flr-locale-picker__option {
      display: flex;
      align-items: center;
      gap: 12px;
      box-sizing: border-box;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      color: var(--color-ink-2, #475569);
      font-size: 14px;
      text-decoration: none;
      transition:
        background 140ms,
        color 140ms;
    }
    .flr-locale-picker__option:hover,
    .flr-locale-picker__option:focus-visible {
      background: var(--color-paper-2, rgba(30, 41, 59, 0.04));
      color: var(--color-ink, #1e293b);
    }
    .flr-locale-picker__option.is-current {
      color: var(--color-ink, #1e293b);
    }
    .flr-locale-picker__option.is-unavailable,
    .flr-locale-picker__option.is-unavailable:hover {
      background: transparent;
      color: var(--color-ink-3, #64748b);
      cursor: not-allowed;
    }
    .flr-locale-picker__endonym {
      flex: 1;
    }
    .flr-locale-picker__note {
      display: block;
      font-size: 12px;
      line-height: 1.35;
    }
    .flr-locale-picker__code {
      font-family: var(
        --font-mono,
        'DM Mono',
        ui-monospace,
        SFMono-Regular,
        Menlo,
        Consolas,
        monospace
      );
      font-size: var(--label-size, 11px);
      letter-spacing: var(--label-tracking, 0.14em);
      text-transform: uppercase;
      color: var(--color-ink-3, #64748b);
    }
    .flr-locale-picker__check {
      width: 12px;
      flex-shrink: 0;
      visibility: hidden;
    }
    .flr-locale-picker__option.is-current .flr-locale-picker__check {
      visibility: visible;
    }
  `,
})
export class SiteLocalePickerComponent {
  readonly options = input.required<readonly SiteLocaleOption[]>();
  readonly current = input.required<SiteLocale>();
  readonly label = input.required<string>();
  readonly unavailableLabel = input<string>();
  readonly pageLoad = input(false, { transform: booleanAttribute });

  protected readonly open = signal(false);
  protected readonly icon = GLYPHS.languages;
  protected readonly triggerLabel = computed(() => {
    const current = this.options().find((option) => option.code === this.current());
    return `${this.label()}: ${current?.endonym ?? this.current()}`;
  });
  protected readonly unavailableText = computed(
    () => this.unavailableLabel() ?? localeEntry(this.current()).localeUnavailable,
  );
  protected readonly positions = POSITIONS;
  protected readonly panelId = `flr-locale-picker-panel-${nextPanelId++}`;

  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly links = viewChildren(SiteLocaleLinkDirective);
  private readonly currentIndex = computed(() =>
    Math.max(
      0,
      this.options()
        .filter((option) => !option.unavailable)
        .findIndex((option) => option.code === this.current()),
    ),
  );

  private readonly keyManager = new FocusKeyManager(this.links, this.injector)
    .withWrap()
    .withHomeAndEnd()
    .withTypeAhead();

  protected focusCurrent(): void {
    afterNextRender(() => this.keyManager.setActiveItem(this.currentIndex()), {
      injector: this.injector,
    });
  }

  protected onDetach(): void {
    this.open.set(false);
    const active = this.document.activeElement;
    if (!active || active === this.document.body) {
      this.trigger().nativeElement.focus();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.open.set(false);
      return;
    }
    this.keyManager.onKeydown(event);
  }
}
