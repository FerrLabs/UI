import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IconPlayDirective } from '../icon/icon-play.directive';
import { markColorOnDark } from '../app-rail/mark-color';

let sidebarCounter = 0;

@Component({
  selector: 'flr-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [A11yModule],
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <aside
      class="flr-sb"
      [class.flr-sb--collapsed]="collapsed()"
      [class.flr-sb--drawer-open]="drawerOpen()"
      [style.width]="widthPx()"
    >
      <div
        #panel
        class="flr-sb__panel"
        [id]="panelId"
        [cdkTrapFocus]="drawerOpen()"
        [cdkTrapFocusAutoCapture]="drawerOpen()"
        [attr.role]="drawerOpen() ? 'dialog' : null"
        [attr.aria-modal]="drawerOpen() ? 'true' : null"
        [attr.aria-label]="drawerOpen() ? drawerLabel() : null"
      >
        <div class="flr-sb__switcher"><ng-content select="[sidebar-switcher]" /></div>
        <div class="flr-sb__brand"><ng-content select="[sidebar-brand]" /></div>
        <div class="flr-sb__project"><ng-content select="[sidebar-project]" /></div>
        <nav class="flr-sb__nav" [attr.aria-label]="navLabel()"><ng-content /></nav>
        <div class="flr-sb__footer">
          <div class="flr-sb__extra"><ng-content select="[sidebar-footer]" /></div>
        </div>
        <button
          type="button"
          class="flr-sb__backdrop"
          [attr.aria-label]="drawerCloseLabel()"
          (click)="drawerOpen.set(false)"
        ></button>
      </div>
    </aside>
  `,
  styles: `
    :host {
      display: contents;
    }
    .flr-sb {
      flex-shrink: 0;
      height: var(--flr-sidebar-height, 100dvh);
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      flex-direction: column;
      background: var(--color-app-sidebar, #f6f8fb);
      border-right: 1px solid var(--flr-sidebar-border, var(--color-rule, rgba(30, 41, 59, 0.14)));
      transition: width 220ms ease;
    }
    .flr-sb__panel {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .flr-sb__brand {
      height: 64px;
      min-height: 64px;
      box-sizing: border-box;
      display: flex;
      align-items: stretch;
      border-bottom: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
    }
    .flr-sb--collapsed .flr-sb__brand {
      justify-content: center;
    }
    .flr-sb__brand:empty,
    .flr-sb__project:empty,
    .flr-sb__switcher:empty,
    .flr-sb__extra:empty,
    .flr-sb__brand:has(> div:only-child:empty),
    .flr-sb__project:has(> div:only-child:empty),
    .flr-sb__switcher:has(> div:only-child:empty),
    .flr-sb__extra:not(:has(> :not(:empty))) {
      display: none;
    }
    .flr-sb__switcher {
      padding: 12px 12px 4px;
      transition: padding 220ms ease;
    }
    .flr-sb--collapsed .flr-sb__switcher {
      padding: 12px 8px 4px;
    }
    .flr-sb__extra {
      padding: 4px 4px 8px;
    }
    .flr-sb__nav {
      flex: 1;
      padding: 8px;
      overflow-y: auto;
    }
    .flr-sb__footer {
      border-top: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      padding: 8px;
    }
    .flr-sb__footer:not(:has(.flr-sb__extra > :not(:empty))) {
      display: none;
    }
    .flr-sb__backdrop {
      display: none;
    }
    @media (max-width: 880px) {
      .flr-sb {
        position: fixed;
        inset: 0 auto 0 0;
        z-index: 40;
        height: 100dvh;
        max-width: calc(100vw - 56px);
        overscroll-behavior: contain;
        visibility: hidden;
        translate: -100% 0;
        transition:
          translate 220ms ease,
          visibility 0s 220ms;
      }
      .flr-sb--drawer-open {
        visibility: visible;
        translate: 0 0;
        transition:
          translate 220ms ease,
          visibility 0s;
      }
      .flr-sb__backdrop {
        display: block;
        position: absolute;
        top: 0;
        left: 100%;
        width: calc(100vw - 100%);
        height: 100%;
        padding: 0;
        border: none;
        background: var(--flr-sidebar-backdrop, var(--color-scrim, rgba(15, 23, 42, 0.5)));
        opacity: 0;
        transition: opacity 220ms ease;
      }
      .flr-sb--drawer-open .flr-sb__backdrop {
        opacity: 1;
      }
      .flr-sb__backdrop:focus-visible {
        outline: 2px solid #ffffff;
        outline-offset: -4px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .flr-sb,
      .flr-sb__backdrop,
      .flr-sb__switcher {
        transition: none;
      }
    }
  `,
})
export class SidebarComponent {
  readonly collapsed = model(false);
  readonly drawerOpen = model(false);
  readonly navLabel = input('Sections');
  readonly drawerLabel = input('Navigation');
  readonly drawerCloseLabel = input('Close navigation');
  readonly width = input(256);
  readonly collapsedWidth = input(64);

  readonly panelId = `flr-sb-${++sidebarCounter}`;

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  protected readonly widthPx = computed(() =>
    this.collapsed() ? `${this.collapsedWidth()}px` : `${this.width()}px`,
  );

  protected onEscape(): void {
    if (!this.drawerOpen()) return;
    if (this.panel().nativeElement.querySelector('[aria-expanded="true"]')) return;
    this.drawerOpen.set(false);
  }
}

@Component({
  selector: 'flr-sidebar-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flr-sb-section">
      @if (title()) {
        <div
          class="mono flr-sb-section__title"
          [class.flr-sb-section__title--collapsed]="collapsed()"
        >
          {{ title() }}
        </div>
      }
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .flr-sb-section {
      margin-bottom: 14px;
    }
    .flr-sb-section__title {
      font-family: var(--font-mono, 'DM Mono', ui-monospace, monospace);
      padding: 4px 10px;
      font-size: var(--label-size, 11px);
      letter-spacing: var(--label-tracking, 0.14em);
      text-transform: uppercase;
      color: var(--color-ink-3, #64748b);
      margin-bottom: 6px;
      overflow: hidden;
      white-space: nowrap;
      transition:
        opacity 160ms ease,
        max-height 220ms ease,
        padding 220ms ease,
        margin-bottom 220ms ease;
    }
    .flr-sb-section__title--collapsed {
      padding: 0 10px;
      margin-bottom: 0;
      opacity: 0;
      max-height: 0;
    }
  `,
})
export class SidebarSectionComponent {
  readonly title = input<string | null>(null);
  readonly collapsed = input(false);
}

@Component({
  selector: 'flr-sidebar-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (href() && !disabled()) {
      <a
        class="flr-sb-item"
        flrIconPlay
        [class.flr-sb-item--active]="active()"
        [class.flr-sb-item--danger]="danger()"
        [class.flr-sb-item--collapsed]="collapsed()"
        [href]="href()"
        [attr.aria-current]="active() ? 'page' : null"
        [attr.title]="collapsed() ? label() : null"
        [style.--flr-sb-accent]="accentColor()"
        (click)="handleClick($event)"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <button
        type="button"
        class="flr-sb-item"
        flrIconPlay
        [class.flr-sb-item--active]="active()"
        [class.flr-sb-item--danger]="danger()"
        [class.flr-sb-item--collapsed]="collapsed()"
        [disabled]="disabled()"
        [attr.aria-current]="active() ? 'page' : null"
        [attr.title]="collapsed() ? label() : null"
        [style.--flr-sb-accent]="accentColor()"
        (click)="handleClick($event)"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </button>
    }

    <ng-template #body>
      <span class="flr-sb-item__icon"><ng-content select="[item-icon]" /></span>
      <span class="flr-sb-item__label">{{ label() }}</span>
      @if (badge() != null) {
        <span class="mono flr-sb-item__badge">{{ badge() }}</span>
      }
    </ng-template>
  `,
  imports: [NgTemplateOutlet, IconPlayDirective],
  host: {
    '[style.--flr-sb-accent-on-dark]': 'accentOnDark()',
  },
  styles: `
    :host {
      display: block;
    }
    .flr-sb-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 32px;
      box-sizing: border-box;
      padding: 5px 10px;
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      background: transparent;
      border: none;
      cursor: pointer;
      color: var(--color-ink-2, #475569);
      font-size: 13px;
      font-family: var(--font-display, 'Fraunces', Georgia, ui-serif, serif);
      transition: background 120ms;
      position: relative;
      text-decoration: none;
      text-align: left;
      overflow: hidden;
    }
    .flr-sb-item:hover {
      background: var(--color-app-nav-hover, rgba(30, 41, 59, 0.03));
    }
    .flr-sb-item--active {
      background: var(--color-app-nav-active, rgba(30, 41, 59, 0.06));
      color: var(--color-ink, #1e293b);
    }
    .flr-sb-item--active:hover {
      background: var(--color-app-nav-active, rgba(30, 41, 59, 0.06));
    }
    .flr-sb-item--danger {
      color: var(--color-danger-fg, #7f1d1d);
    }
    .flr-sb-item:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }
    .flr-sb-item__icon {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
      color: var(--color-ink-3, #64748b);
      font-size: 14px;
      line-height: 1;
      transition:
        transform 220ms ease,
        color 160ms ease;
    }
    .flr-sb-item__icon ::ng-deep svg:not([width]) {
      width: 20px;
      height: 20px;
      display: block;
    }
    .flr-sb-item--active .flr-sb-item__icon {
      color: var(
        --flr-sb-active-icon,
        var(--flr-sb-accent, var(--color-accent, var(--color-ink, #1e293b)))
      );
    }
    .flr-sb-item--collapsed .flr-sb-item__icon {
      transform: translateX(4px);
    }
    .flr-sb-item__label {
      flex: 1;
      text-align: left;
      overflow: hidden;
      white-space: nowrap;
      transition:
        opacity 160ms ease,
        max-width 220ms ease;
    }
    .flr-sb-item--collapsed .flr-sb-item__label {
      opacity: 0;
      max-width: 0;
    }
    .flr-sb-item__badge {
      font-family: var(--font-mono, 'DM Mono', ui-monospace, monospace);
      font-size: 11px;
      padding: 1px 7px;
      border-radius: var(--radius-full, 999px);
      background: var(--color-rule, rgba(30, 41, 59, 0.14));
      color: var(--color-ink-2, #475569);
      white-space: nowrap;
    }
    .flr-sb-item--active .flr-sb-item__badge {
      background: var(--flr-sb-accent, var(--color-accent, var(--color-ink, #1e293b)));
      color: #fff;
    }
    .flr-sb-item--collapsed .flr-sb-item__badge {
      opacity: 0;
      max-width: 0;
      padding: 0;
      overflow: hidden;
    }
    @media (pointer: coarse) {
      .flr-sb-item {
        min-height: 44px;
      }
    }
  `,
})
export class SidebarItemComponent {
  readonly href = input<string | null>(null);
  readonly label = input.required<string>();
  readonly active = input(false);
  readonly badge = input<string | number | null>(null);
  readonly collapsed = input(false);
  readonly accent = input<string | null>(null);
  readonly danger = input(false);
  readonly disabled = input(false);

  readonly selected = output<void>();

  protected readonly accentColor = computed(
    () => this.accent() ?? 'var(--color-accent, var(--color-ink, #1e293b))',
  );

  protected readonly accentOnDark = computed(() => {
    const accent = this.accent();
    return accent ? markColorOnDark(accent) : null;
  });

  protected handleClick(event: MouseEvent): void {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }
    if (this.href() && (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)) {
      return;
    }
    if (this.href()) event.preventDefault();
    this.selected.emit();
  }
}
