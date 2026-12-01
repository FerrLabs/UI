import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  forwardRef,
  inject,
  InjectionToken,
  Injector,
  input,
  model,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { IconPlayDirective } from '../icon/icon-play.directive';
import { FocusKeyManager, type FocusableOption } from '@angular/cdk/a11y';
import { type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';

export type MenuAlign = 'start' | 'end';
export type MenuDirection = 'down' | 'up';

export interface MenuFocusable {
  focus(): void;
  disabled(): boolean;
}

export const MENU_FOCUSABLE = new InjectionToken<MenuFocusable>('flr-menu-focusable');

@Component({
  selector: 'flr-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../overlay/cdk-overlay.css'],
  imports: [OverlayModule],
  host: {
    '[class.flr-menu--block]': 'block()',
  },
  template: `
    <!-- TODO(#122): the click handler sits on this wrapper rather than on the projected
         trigger. Clicks and Enter/Space bubble up from the projected button so the menu is
         operable, but moving the handler onto the trigger would change the component contract. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <span class="flr-menu" cdkOverlayOrigin #origin="cdkOverlayOrigin" (click)="toggle()">
      <ng-content select="[flr-menu-trigger]" />
    </span>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions()"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      (backdropClick)="open.set(false)"
      (attach)="onAttach()"
      (detach)="onDetach()"
    >
      <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
      <div
        class="flr-menu__panel"
        role="menu"
        [class.flr-menu__panel--up]="direction() === 'up'"
        [style.min-width.px]="minWidth()"
        (click)="open.set(false)"
        (keydown)="onKeydown($event)"
      >
        <ng-content select="[flr-menu-content]" />
      </div>
    </ng-template>
  `,
  styles: `
    flr-menu {
      display: inline-flex;
      position: relative;
    }
    flr-menu.flr-menu--block,
    flr-menu.flr-menu--block > .flr-menu {
      display: flex;
      width: 100%;
    }
    .flr-menu__panel {
      background: var(--color-card, #ffffff);
      border: 1px solid var(--color-card-rule, rgba(30, 41, 59, 0.1));
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      box-shadow: var(
        --shadow-overlay,
        0 8px 24px color-mix(in srgb, var(--color-shadow, #0f172a) 14%, transparent)
      );
      padding: 6px;
      animation: flr-menu-in 120ms ease-out;
    }
    .flr-menu__panel--up {
      --flr-menu-shift: 4px;
    }
    @keyframes flr-menu-in {
      from {
        opacity: 0;
        transform: translateY(var(--flr-menu-shift, -4px));
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .flr-menu__panel {
        animation: none;
      }
    }
  `,
})
export class MenuComponent {
  readonly align = input<MenuAlign>('start');
  readonly direction = input<MenuDirection>('down');
  readonly block = input(false);
  readonly minWidth = input(220);
  readonly open = model(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  constructor() {
    afterRenderEffect(() => {
      const expanded = this.open();
      const trigger = this.host.nativeElement.querySelector('[flr-menu-trigger]');
      if (!trigger) {
        return;
      }
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-expanded', String(expanded));
    });
  }

  protected readonly positions = computed<ConnectedPosition[]>(() => {
    const x = this.align() === 'end' ? 'end' : 'start';
    const below: ConnectedPosition = {
      originX: x,
      originY: 'bottom',
      overlayX: x,
      overlayY: 'top',
      offsetY: 6,
    };
    const above: ConnectedPosition = {
      originX: x,
      originY: 'top',
      overlayX: x,
      overlayY: 'bottom',
      offsetY: -6,
    };
    return this.direction() === 'up' ? [above, below] : [below, above];
  });

  protected toggle(): void {
    this.open.set(!this.open());
  }

  private readonly items = contentChildren(MENU_FOCUSABLE, { descendants: true });

  private readonly optionsByItem = new WeakMap<MenuFocusable, FocusableOption>();

  private readonly options = computed<FocusableOption[]>(() =>
    this.items().map((item) => {
      const option = this.optionsByItem.get(item) ?? {
        focus: () => item.focus(),
        get disabled() {
          return item.disabled();
        },
      };
      this.optionsByItem.set(item, option);
      return option;
    }),
  );

  private readonly keyManager = new FocusKeyManager(this.options, this.injector)
    .withWrap()
    .withHomeAndEnd()
    .withTypeAhead()
    .skipPredicate((item) => item.disabled === true);

  syncActiveItem(item: MenuFocusable): void {
    const index = this.items().indexOf(item);
    if (index !== -1) {
      this.keyManager.updateActiveItem(index);
    }
  }

  protected onAttach(): void {
    afterNextRender(() => this.keyManager.setFirstItemActive(), { injector: this.injector });
  }

  protected onDetach(): void {
    this.open.set(false);
    const active = document.activeElement;
    if (!active || active === document.body) {
      const trigger = this.host.nativeElement.querySelector<HTMLElement>('[flr-menu-trigger]');
      const target = trigger?.matches(FOCUSABLE)
        ? trigger
        : trigger?.querySelector<HTMLElement>(FOCUSABLE);
      target?.focus();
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

@Component({
  selector: 'flr-menu-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, IconPlayDirective],
  providers: [{ provide: MENU_FOCUSABLE, useExisting: forwardRef(() => MenuItemComponent) }],
  template: `
    @if (href() && !disabled()) {
      <a
        class="flr-menu-item"
        flrIconPlay
        [class.flr-menu-item--danger]="destructive()"
        [href]="href()"
        role="menuitem"
        #control
      >
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <button
        type="button"
        class="flr-menu-item"
        flrIconPlay
        [class.flr-menu-item--danger]="destructive()"
        [attr.role]="checked() === undefined ? 'menuitem' : 'menuitemradio'"
        [attr.aria-checked]="checked() ?? null"
        #control
        [disabled]="disabled()"
        (click)="onClick($event)"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </button>
    }

    <ng-template #body>
      <span class="flr-menu-item__icon"><ng-content select="[menu-item-icon]" /></span>
      <span class="flr-menu-item__label"><ng-content /></span>
      <span class="flr-menu-item__shortcut"><ng-content select="[menu-item-shortcut]" /></span>
    </ng-template>
  `,
  styles: `
    :host {
      display: block;
    }
    .flr-menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      font-size: 14px;
      font-family: var(--font-mono, 'DM Mono', ui-monospace, monospace);
      color: var(--color-ink-2, #475569);
      background: transparent;
      border: none;
      cursor: pointer;
      width: 100%;
      text-align: left;
      text-decoration: none;
      transition:
        background 140ms ease,
        color 140ms ease;
    }
    .flr-menu-item:hover {
      background: var(--color-paper-2, rgba(30, 41, 59, 0.04));
      color: var(--color-ink, #1e293b);
    }
    .flr-menu-item:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
    .flr-menu-item:disabled:hover {
      background: transparent;
      color: var(--color-ink-2, #475569);
    }
    .flr-menu-item--danger {
      color: var(--color-danger-text, #dc2626);
    }
    .flr-menu-item--danger:hover {
      color: var(--color-danger-fg, #7f1d1d);
      background: color-mix(
        in oklab,
        var(--color-danger, #dc2626) 8%,
        var(--color-paper, transparent)
      );
    }
    .flr-menu-item__icon {
      width: 16px;
      display: inline-flex;
      justify-content: center;
      flex-shrink: 0;
    }
    .flr-menu-item__icon:empty {
      display: none;
    }
    .flr-menu-item__icon ::ng-deep svg:not([width]) {
      width: 16px;
      height: 16px;
      display: block;
    }
    .flr-menu-item__label {
      flex: 1;
      min-width: 0;
    }
    .flr-menu-item__shortcut {
      font-size: 11px;
      font-family: var(--font-mono, 'DM Mono', ui-monospace, monospace);
      color: var(--color-ink-3, #64748b);
    }
    .flr-menu-item__shortcut:empty {
      display: none;
    }
    @media (pointer: coarse) {
      .flr-menu-item {
        min-height: 44px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .flr-menu-item {
        transition: none;
      }
    }
  `,
})
export class MenuItemComponent implements MenuFocusable {
  readonly href = input<string | null>(null);
  readonly disabled = input(false);
  readonly destructive = input(false);
  readonly keepOpen = input(false);
  readonly checked = input<boolean | undefined>(undefined);

  readonly selected = output<void>();

  private readonly control = viewChild<ElementRef<HTMLElement>>('control');

  focus(): void {
    this.control()?.nativeElement.focus();
  }

  protected onClick(event: Event): void {
    if (this.disabled()) return;
    if (this.keepOpen()) event.stopPropagation();
    this.selected.emit();
  }
}

@Component({
  selector: 'flr-menu-separator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="flr-menu-separator" role="separator"></div>`,
  styles: `
    :host {
      display: block;
    }
    .flr-menu-separator {
      margin: 4px 0;
      height: 1px;
      background: var(--color-rule, rgba(30, 41, 59, 0.14));
    }
  `,
})
export class MenuSeparatorComponent {}

@Component({
  selector: 'flr-menu-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="flr-menu-label"><ng-content /></div>`,
  styles: `
    :host {
      display: block;
    }
    .flr-menu-label {
      padding: 6px 12px;
      font-family: var(--font-mono, 'DM Mono', ui-monospace, monospace);
      font-size: var(--label-size, 11px);
      letter-spacing: var(--label-tracking, 0.14em);
      text-transform: uppercase;
      color: var(--color-ink-3, #64748b);
    }
  `,
})
export class MenuLabelComponent {}
