import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { OverlayModule, type ConnectedPosition } from '@angular/cdk/overlay';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { deprecatedInput } from '../deprecation/warn-deprecated';
import { SiteCardComponent } from '../site-card/site-card.component';
import { IconPlayDirective } from '../icon/icon-play.directive';
import { isTrustedIconMarkup } from '../icon/icon-markup';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { enterPanelOnTab, leavePanelOnTab } from '../overlay/panel-tab';

const COMPACT_PANEL_WIDTH = 280;
const CARD_INSET = 12;

export interface ProjectSwitcherItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly meta?: string;
  readonly href?: string;
  readonly searchTerms?: string;
}

export interface ProjectSwitcherPlaceholder {
  readonly label: string;
  readonly icon?: string;
  readonly meta?: string;
}

@Component({
  selector: 'flr-project-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../overlay/cdk-overlay.css'],
  imports: [SiteCardComponent, IconPlayDirective, IconMarkupDirective, OverlayModule],
  host: {
    '(document:mousedown)': 'onDocumentDown($event)',
    '(document:keydown.escape)': 'close()',
    '(focusout)': 'onFocusOut($event)',
    '[attr.title]': 'null',
    '[class.flr-ps--brand]': "variant() === 'brand'",
    '[class.flr-ps--compact]': 'compact()',
  },
  template: `
    @if (variant() === 'brand') {
      <button
        type="button"
        class="flr-ps__brand"
        flrIconPlay
        [attr.aria-expanded]="open()"
        [attr.aria-label]="compact() ? displayedLabel() : null"
        (click)="toggle()"
        (keydown)="onTriggerKeydown($event)"
      >
        @if (displayedIcon()) {
          <span class="flr-ps__trigger-icon">
            @if (isIcon(displayedIcon())) {
              <span [flrIconMarkup]="displayedIcon()"></span>
            } @else {
              {{ displayedIcon() }}
            }
          </span>
        } @else {
          <span class="flr-ps__monogram" aria-hidden="true">{{ monogram() }}</span>
        }
        <span class="flr-ps__brand-text" [attr.aria-hidden]="compact() || null">
          <span class="flr-ps__brand-label">{{ displayedLabel() }}</span>
          @if (displayedMeta()) {
            <span class="flr-ps__brand-meta">{{ displayedMeta() }}</span>
          }
        </span>
        <span
          class="flr-ps__brand-chev"
          aria-hidden="true"
          [flrIconMarkup]="glyphs.chevronDown"
        ></span>
      </button>
    } @else {
      <flr-site-card
        [label]="displayedLabel()"
        (select)="toggle()"
        (keydown)="onTriggerKeydown($event)"
      >
        @if (displayedIcon()) {
          <span site-card-icon class="flr-ps__trigger-icon">
            @if (isIcon(displayedIcon())) {
              <span [flrIconMarkup]="displayedIcon()"></span>
            } @else {
              {{ displayedIcon() }}
            }
          </span>
        }
        @if (triggerEyebrow()) {
          <span site-card-eyebrow data-flr-deprecation-reported>{{ triggerEyebrow() }}</span>
        }
        @if (displayedMeta()) {
          <span site-card-meta>{{ displayedMeta() }}</span>
        }
      </flr-site-card>
    }

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions()"
      [cdkConnectedOverlayFlexibleDimensions]="true"
      [cdkConnectedOverlayViewportMargin]="8"
      [cdkConnectedOverlayDisableClose]="true"
      (detach)="close()"
    >
      <div
        #panel
        class="flr-ps__panel"
        role="group"
        animate.leave="flr-ps__panel--leaving"
        [class.flr-ps__panel--brand]="variant() === 'brand'"
        [class.flr-ps__panel--compact]="compact()"
        [style.width.px]="panelWidth()"
        [attr.aria-label]="title()"
        (keydown)="onPanelKeydown($event)"
        (focusout)="onFocusOut($event)"
      >
        @if (items().length > 0) {
          <div class="flr-ps__search-wrap">
            <input
              #searchInput
              type="text"
              class="flr-ps__search"
              [attr.aria-label]="title()"
              [value]="query()"
              [placeholder]="searchPlaceholder()"
              (input)="query.set($any($event.target).value)"
              (keydown)="onInputKey($event)"
            />
          </div>
        }
        <div class="flr-ps__list">
          @if (filtered().length === 0) {
            <div class="flr-ps__empty">
              {{ query().trim() && items().length > 0 ? noResultsState() : emptyState() }}
            </div>
          } @else {
            @for (item of filtered(); track item.id; let idx = $index) {
              <button
                #row
                type="button"
                class="flr-ps__item"
                flrIconPlay
                [class.flr-ps__item--hl]="idx === highlight()"
                [attr.title]="item.label"
                [attr.aria-current]="item.id === current()?.id ? 'true' : null"
                (mouseenter)="highlight.set(idx)"
                (click)="onSelect(item)"
              >
                <span class="flr-ps__item-icon">
                  @if (isIcon(item.icon)) {
                    <span [flrIconMarkup]="item.icon"></span>
                  } @else {
                    {{ item.icon }}
                  }
                </span>
                <span class="flr-ps__item-body">
                  <span
                    class="flr-ps__item-label"
                    [class.flr-ps__item-label--current]="item.id === current()?.id"
                    >{{ item.label }}</span
                  >
                  @if (item.meta) {
                    <span class="flr-ps__item-meta">{{ item.meta }}</span>
                  }
                </span>
                @if (item.id === current()?.id) {
                  <span
                    class="flr-ps__check"
                    aria-hidden="true"
                    [flrIconMarkup]="glyphs.check"
                  ></span>
                }
              </button>
            }
          }
        </div>
        @if (viewAllLabel() || createLabel()) {
          <div class="flr-ps__sep"></div>
          @if (viewAllLabel(); as label) {
            <button type="button" class="flr-ps__footer-btn" (click)="onViewAll()">
              <span
                class="flr-ps__footer-icon"
                aria-hidden="true"
                [flrIconMarkup]="glyphs.arrowRight"
              ></span>
              <span class="flr-ps__footer-label">{{ label }}</span>
            </button>
          }
          @if (createLabel(); as label) {
            <button type="button" class="flr-ps__footer-btn" (click)="onCreate()">
              <span
                class="flr-ps__footer-icon"
                aria-hidden="true"
                [flrIconMarkup]="glyphs.plus"
              ></span>
              <span class="flr-ps__footer-label">{{ label }}</span>
            </button>
          }
        }
      </div>
    </ng-template>
  `,
  styles: `
    flr-project-switcher {
      display: block;
      position: relative;
    }
    flr-project-switcher.flr-ps--brand {
      display: flex;
      flex: 1;
      min-width: 0;
      align-self: stretch;
      height: 100%;
    }
    .flr-ps__brand {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      padding: 0 18px;
      margin: 0;
      border: none;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      overflow: hidden;
      transition:
        padding 220ms ease,
        gap 220ms ease,
        background 140ms ease;
    }
    .flr-ps__brand:hover {
      background: var(--color-app-nav-hover, rgba(30, 41, 59, 0.03));
    }
    .flr-ps__brand-text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow: hidden;
      transition:
        flex-grow 220ms ease,
        opacity 140ms ease;
    }
    .flr-ps__brand-label {
      font-family: var(--font-display, 'Fraunces', Georgia, ui-serif, serif);
      font-weight: 700;
      font-size: 15px;
      line-height: 1.1;
      color: var(--color-ink, #1e293b);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flr-ps__brand-meta {
      font-size: 11px;
      line-height: 1.1;
      color: var(--color-ink-3, #64748b);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .flr-ps__brand-chev {
      display: inline-flex;
      flex-shrink: 0;
      max-width: 16px;
      overflow: hidden;
      transition:
        max-width 220ms ease,
        opacity 140ms ease;
      opacity: 0.7;
      color: var(--color-ink-3, #64748b);
    }
    .flr-ps__panel.flr-ps__panel--brand {
      margin-top: 0;
      border-radius: 0 0 var(--radius-card, 16px) var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
    }
    flr-project-switcher.flr-ps--compact .flr-ps__brand {
      gap: 0;
      padding: 8px;
    }
    flr-project-switcher.flr-ps--compact .flr-ps__brand-text {
      flex-grow: 0;
      opacity: 0;
    }
    flr-project-switcher.flr-ps--compact .flr-ps__brand-chev {
      max-width: 0;
      opacity: 0;
    }
    flr-project-switcher.flr-ps--compact .flr-ps__brand:hover {
      background: transparent;
    }
    flr-project-switcher.flr-ps--compact .flr-ps__monogram {
      width: var(--flr-ps-compact-size, 48px);
      margin-right: 0;
      border-radius: var(--radius-modal, 24px);
      corner-shape: var(--corner-shape, round);
      opacity: 1;
    }
    flr-project-switcher.flr-ps--compact .flr-ps__brand:hover .flr-ps__monogram {
      background: var(--color-app-nav-active, rgba(30, 41, 59, 0.06));
    }
    .flr-ps__panel.flr-ps__panel--compact {
      margin: 8px 0 0 10px;
      border-radius: var(--radius-modal, 24px);
      corner-shape: var(--corner-shape, round);
    }
    .flr-ps__monogram {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 0;
      height: 100%;
      margin-right: -10px;
      overflow: hidden;
      opacity: 0;
      flex: none;
      border-radius: var(--radius-card, 16px);
      corner-shape: var(--corner-shape, round);
      background: var(--color-app-bg-2, #f1f5f9);
      color: var(--color-ink, #1e293b);
      font-family: var(--font-display, 'Fraunces', Georgia, ui-serif, serif);
      font-weight: 700;
      font-size: 15px;
      transition:
        width 220ms ease,
        margin-right 220ms ease,
        opacity 140ms ease,
        border-radius 220ms ease,
        background 140ms ease;
    }
    .flr-ps__trigger-icon,
    .flr-ps__item-icon {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }
    .flr-ps__brand .flr-ps__trigger-icon {
      margin-inline: auto;
    }
    .flr-ps__trigger-icon svg:not([width]),
    .flr-ps__item-icon svg:not([width]) {
      width: 18px;
      height: 18px;
      display: block;
    }
    .flr-ps__panel {
      flex: none;
      box-sizing: border-box;
      max-width: 100%;
      margin-top: 4px;
      background: var(--color-card, #fff);
      border: 1px solid var(--color-rule, rgba(30, 41, 59, 0.14));
      border-radius: var(--radius-modal, 24px);
      corner-shape: var(--corner-shape, round);
      box-shadow: var(
        --shadow-overlay,
        0 8px 24px color-mix(in srgb, var(--color-shadow, #0f172a) 14%, transparent)
      );
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: 480px;
      animation: flr-ps-in 140ms ease-out;
    }
    .flr-ps__panel--leaving {
      animation: flr-ps-out 100ms ease-in forwards;
    }
    @keyframes flr-ps-out {
      from {
        opacity: 1;
        transform: none;
      }
      to {
        opacity: 0;
        transform: translateY(-4px);
      }
    }
    @keyframes flr-ps-in {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    .flr-ps__search-wrap {
      flex: none;
      padding: 0 6px 6px;
    }
    .flr-ps__search {
      width: 100%;
      padding: 6px 10px;
      font-size: 13px;
      border: 1px solid var(--color-ink-3, #64748b);
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      background: var(--color-app-bg-2, #f8fafc);
      color: var(--color-ink, #0f172a);
      outline: none;
      box-sizing: border-box;
    }
    .flr-ps__search::placeholder {
      color: var(--color-ink-3, #5d6b80);
      opacity: 1;
    }
    .flr-ps__list {
      overflow-y: auto;
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    @media (pointer: coarse) {
      .flr-ps__search {
        font-size: 16px;
      }
    }
    .flr-ps__item:focus-visible,
    .flr-ps__footer-btn:focus-visible,
    .flr-ps__brand:focus-visible,
    .flr-ps__search:focus-visible {
      outline: 2px solid var(--color-ink, #0f172a);
      outline-offset: -2px;
    }
    .flr-ps__empty {
      padding: 12px 10px;
      font-size: 12px;
      color: var(--color-ink-3, #94a3b8);
      text-align: center;
    }
    .flr-ps__item {
      width: 100%;
      padding: 8px 10px;
      display: flex;
      align-items: center;
      gap: 10px;
      background: transparent;
      border: none;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      cursor: pointer;
      color: var(--color-ink, #0f172a);
      text-align: left;
      transition: background 80ms;
    }
    .flr-ps__item--hl {
      background: var(--color-app-nav-hover, rgba(30, 41, 59, 0.06));
    }
    .flr-ps__item-body {
      flex: 1;
      min-width: 0;
    }
    .flr-ps__item-label {
      display: block;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .flr-ps__item-label--current {
      font-weight: 600;
    }
    .flr-ps__item-meta {
      display: block;
      font-size: 11px;
      color: var(--color-ink-3, #94a3b8);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .flr-ps__check,
    .flr-ps__footer-icon {
      display: inline-flex;
      flex-shrink: 0;
    }
    .flr-ps__check {
      color: var(--color-ink-3, #64748b);
    }
    .flr-ps__sep {
      flex: none;
      height: 1px;
      background: var(--color-rule, rgba(30, 41, 59, 0.1));
      margin: 4px -6px;
    }
    .flr-ps__footer-btn {
      flex: none;
      width: 100%;
      padding: 8px 10px;
      display: flex;
      align-items: center;
      gap: 10px;
      background: transparent;
      border: none;
      border-radius: var(--radius-control, 8px);
      corner-shape: var(--corner-shape, round);
      cursor: pointer;
      color: var(--color-ink-2, #475569);
      text-align: left;
      font-size: 13px;
      transition: background 80ms;
    }
    .flr-ps__footer-btn:hover {
      background: var(--color-app-nav-hover, rgba(30, 41, 59, 0.06));
    }
    .flr-ps__footer-label {
      flex: 1;
    }
    @media (prefers-reduced-motion: reduce) {
      .flr-ps__brand,
      .flr-ps__brand-text,
      .flr-ps__brand-chev,
      .flr-ps__monogram,
      .flr-ps__item,
      .flr-ps__footer-btn {
        transition: none;
      }
      .flr-ps__panel,
      .flr-ps__panel--leaving {
        animation: none;
      }
    }
  `,
})
export class ProjectSwitcherComponent {
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly origin = this.hostEl;
  protected readonly glyphs = GLYPHS_16;
  private readonly shell = inject(SHELL_CONTEXT, { optional: true });
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly originWidth = signal(0);
  private readonly rows = viewChildren<ElementRef<HTMLButtonElement>>('row');

  readonly current = input<ProjectSwitcherItem | null>(null);
  readonly items = input<readonly ProjectSwitcherItem[]>([]);
  readonly title = input('Switch');
  readonly searchPlaceholder = input('Search…');
  readonly createLabel = input<string | null>(null);
  readonly viewAllLabel = input<string | null>(null);
  readonly placeholder = input<ProjectSwitcherPlaceholder | null>(null);
  readonly variant = input<'card' | 'brand'>('card');
  readonly triggerEyebrow = input<string | null, string | null>(null, {
    transform: deprecatedInput(
      'flr-project-switcher.triggerEyebrow',
      'flr-project-switcher: the `triggerEyebrow` input is deprecated and goes away in the next major. Remove it, the label and meta carry the context.',
    ),
  });
  readonly emptyState = input('No results');
  readonly noResultsState = input('No matches');

  readonly selectItem = output<string>();
  readonly create = output<void>();
  readonly viewAll = output<void>();

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly highlight = signal(0);

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const items = this.items();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.meta?.toLowerCase().includes(q) ?? false) ||
        (it.searchTerms?.toLowerCase().includes(q) ?? false),
    );
  });

  protected readonly displayedIcon = computed(
    () => this.current()?.icon ?? this.placeholder()?.icon ?? '',
  );
  protected readonly displayedLabel = computed(
    () => this.current()?.label ?? this.placeholder()?.label ?? 'All items',
  );
  protected readonly compact = computed(
    () => this.variant() === 'brand' && (this.shell?.collapsed() ?? false),
  );

  protected readonly panelWidth = computed(() => {
    if (this.compact()) return COMPACT_PANEL_WIDTH;
    const width = this.originWidth();
    return this.variant() === 'brand' ? width : Math.max(width - 2 * CARD_INSET, 0);
  });

  protected readonly positions = computed<ConnectedPosition[]>(() => {
    if (this.compact()) {
      return [{ originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top' }];
    }
    const inset = this.variant() === 'brand' ? 0 : CARD_INSET;
    return [
      { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetX: inset },
    ];
  });

  protected readonly monogram = computed(
    () => Array.from(this.displayedLabel().trim())[0]?.toLocaleUpperCase() ?? '',
  );

  protected readonly displayedMeta = computed(
    () => this.current()?.meta ?? this.placeholder()?.meta ?? '',
  );

  constructor() {
    effect(() => {
      this.query();
      this.open();
      this.highlight.set(0);
    });
    effect(() => {
      if (!this.open()) return;
      const el = this.searchInput()?.nativeElement;
      setTimeout(() => {
        if (el && !this.coarsePointer()) el.focus();
      }, 0);
    });
  }

  private coarsePointer(): boolean {
    const win = this.hostEl.nativeElement.ownerDocument?.defaultView;
    return win?.matchMedia?.('(pointer: coarse)').matches ?? false;
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.open()) return;
    const next = event.relatedTarget;
    if (next instanceof Node && !this.owns(next)) this.close();
  }

  private owns(node: Node): boolean {
    return (
      this.hostEl.nativeElement.contains(node) ||
      (this.panelRef()?.nativeElement.contains(node) ?? false)
    );
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.open()) enterPanelOnTab(event, this.panelRef()?.nativeElement);
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const panel = this.panelRef()?.nativeElement;
    const trigger = this.hostEl.nativeElement.querySelector<HTMLElement>('button');
    if (panel && trigger && leavePanelOnTab(event, panel, trigger)) this.close();
  }

  private scrollToHighlight(): void {
    this.rows()[this.highlight()]?.nativeElement.scrollIntoView({ block: 'nearest' });
  }

  protected readonly isIcon = isTrustedIconMarkup;

  protected toggle(): void {
    this.originWidth.set(this.hostEl.nativeElement.offsetWidth || 0);
    this.open.set(!this.open());
  }

  protected close(): void {
    this.open.set(false);
    this.query.set('');
  }

  protected onSelect(item: ProjectSwitcherItem): void {
    this.selectItem.emit(item.id);
    this.close();
  }

  protected onCreate(): void {
    this.create.emit();
    this.close();
  }

  protected onViewAll(): void {
    this.viewAll.emit();
    this.close();
  }

  protected onInputKey(event: KeyboardEvent): void {
    const items = this.filtered();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlight.set(Math.min(this.highlight() + 1, Math.max(items.length - 1, 0)));
      this.scrollToHighlight();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlight.set(Math.max(this.highlight() - 1, 0));
      this.scrollToHighlight();
    } else if ((event.key === 'Home' || event.key === 'End') && !this.query().trim()) {
      event.preventDefault();
      this.highlight.set(event.key === 'Home' ? 0 : Math.max(items.length - 1, 0));
      this.scrollToHighlight();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = items[this.highlight()];
      if (item) this.onSelect(item);
    }
  }

  protected onDocumentDown(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.owns(event.target as Node)) this.close();
  }
}
