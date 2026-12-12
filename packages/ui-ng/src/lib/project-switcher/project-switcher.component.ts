import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { CdkDrag, CdkDragHandle, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { OverlayModule, type ConnectedPosition } from '@angular/cdk/overlay';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { deprecatedInput } from '../deprecation/warn-deprecated';
import { SiteCardComponent } from '../site-card/site-card.component';
import { IconPlayDirective } from '../icon/icon-play.directive';
import { isTrustedIconMarkup } from '../icon/icon-markup';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { enterPanelOnTab, leavePanelOnTab } from '../overlay/panel-tab';
import { isInToast } from '../toast/top-layer';
import { applyOrder, movableIds, moveToPosition, moveToRow, sameOrder } from './reorder';
import {
  DEFAULT_REORDER_LABELS,
  fillReorderLabel,
  type ProjectSwitcherReorderLabels,
} from './reorder-labels';

const COMPACT_PANEL_WIDTH = 280;
const CARD_INSET = 12;

let nextId = 0;

interface Pickup {
  readonly id: string;
  readonly ids: readonly string[];
}

export interface ProjectSwitcherItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  readonly meta?: string;
  readonly href?: string;
  readonly searchTerms?: string;
  readonly pinned?: boolean;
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
  styleUrls: ['../overlay/cdk-overlay.css', './project-switcher.component.css'],
  imports: [
    SiteCardComponent,
    IconPlayDirective,
    IconMarkupDirective,
    OverlayModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
  host: {
    '(document:mousedown)': 'onDocumentDown($event)',
    '(document:keydown.escape)': 'onEscape()',
    '(focusout)': 'onFocusOut($event)',
    '[attr.title]': 'null',
    '[class.flr-ps--brand]': "variant() === 'brand'",
    '[class.flr-ps--compact]': 'compact()',
  },
  templateUrl: './project-switcher.component.html',
})
export class ProjectSwitcherComponent {
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly gripHintId = `flr-ps-${nextId++}-grip-hint`;
  protected readonly origin = this.hostEl;
  protected readonly glyphs = GLYPHS_16;
  private readonly shell = inject(SHELL_CONTEXT, { optional: true });
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly originWidth = signal(0);
  private readonly rows = viewChildren<ElementRef<HTMLButtonElement>>('row');
  private readonly grips = viewChildren<ElementRef<HTMLButtonElement>>('grip');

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
  readonly reorderable = input(false, { transform: booleanAttribute });
  readonly reorderLabels = input<ProjectSwitcherReorderLabels>(DEFAULT_REORDER_LABELS);

  readonly selectItem = output<string>();
  readonly create = output<void>();
  readonly viewAll = output<void>();
  readonly reorder = output<readonly string[]>();

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly highlight = signal(0);
  protected readonly announcement = signal('');
  private readonly dragging = signal(false);
  private readonly pickup = signal<Pickup | null>(null);
  private renderedIds: readonly string[] = [];
  private lastMoved: string | null = null;

  protected readonly canReorder = computed(
    () => this.reorderable() && !this.query().trim() && movableIds(this.items()).length > 1,
  );

  protected readonly picked = computed(() => {
    const pickup = this.pickup();
    if (!pickup || !this.canReorder()) return null;
    const item = this.items().find((it) => it.id === pickup.id && !it.pinned);
    return item ? { item, ids: pickup.ids } : null;
  });

  private readonly ordered = computed(() => {
    const picked = this.picked();
    return picked ? applyOrder(this.items(), picked.ids) : this.items();
  });

  protected readonly hint = computed(() => {
    const picked = this.picked();
    return picked ? fillReorderLabel(this.reorderLabels().hint, { label: picked.item.label }) : '';
  });

  protected readonly canSortAt = (index: number): boolean => !this.ordered()[index]?.pinned;

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const items = this.ordered();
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
    effect(() => {
      const ids = movableIds(this.items());
      const reordered = !sameOrder(ids, this.renderedIds);
      this.renderedIds = ids;
      if (reordered && this.lastMoved && untracked(this.open)) this.focusGrip(this.lastMoved, true);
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
      isInToast(node) ||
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
    this.pickup.set(null);
    this.dragging.set(false);
    this.lastMoved = null;
  }

  protected onQuery(value: string): void {
    this.query.set(value);
    if (value.trim()) this.pickup.set(null);
  }

  protected onEscape(): void {
    if (this.dragging()) return;
    if (this.picked()) this.cancelPickup();
    else this.close();
  }

  protected gripLabel(item: ProjectSwitcherItem): string {
    return fillReorderLabel(this.reorderLabels().grip, { label: item.label });
  }

  protected onRowClick(item: ProjectSwitcherItem): void {
    if (this.picked()) this.placeAt(item);
    else this.onSelect(item);
  }

  protected onGripClick(item: ProjectSwitcherItem): void {
    const picked = this.picked();
    if (!picked) this.pickUp(item);
    else if (picked.item.id === item.id) this.drop();
    else this.placeAt(item);
  }

  protected onGripKeydown(event: KeyboardEvent, item: ProjectSwitcherItem): void {
    const picked = this.picked();
    if (picked?.item.id !== item.id) return;
    const position = picked.ids.indexOf(item.id);
    const targets: Record<string, number> = {
      ArrowUp: position - 1,
      ArrowDown: position + 1,
      Home: 0,
      End: picked.ids.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const ids = movableIds(moveToPosition(this.ordered(), item.id, target));
    if (sameOrder(ids, picked.ids)) return;
    this.pickup.set({ id: item.id, ids });
    this.announce(this.reorderLabels().moved, item, ids);
    this.focusGrip(item.id);
  }

  protected cancelPickup(): void {
    const picked = this.picked();
    if (!picked) return;
    this.pickup.set(null);
    this.announce(this.reorderLabels().cancelled, picked.item, movableIds(this.items()));
    this.focusGrip(picked.item.id);
  }

  protected onDragStart(): void {
    this.pickup.set(null);
    this.dragging.set(true);
  }

  protected onDragDrop(event: CdkDragDrop<unknown, unknown, ProjectSwitcherItem>): void {
    this.dragging.set(false);
    const item = event.item.data;
    this.commit(item, movableIds(moveToRow(this.items(), item.id, event.currentIndex)));
  }

  private pickUp(item: ProjectSwitcherItem): void {
    const ids = movableIds(this.items());
    this.pickup.set({ id: item.id, ids });
    this.announce(this.reorderLabels().pickedUp, item, ids);
    this.focusGrip(item.id);
  }

  private placeAt(target: ProjectSwitcherItem): void {
    const picked = this.picked();
    if (!picked) return;
    const ordered = this.ordered();
    const ids = movableIds(moveToRow(ordered, picked.item.id, ordered.indexOf(target)));
    this.pickup.set({ id: picked.item.id, ids });
    this.drop();
  }

  private drop(): void {
    const picked = this.picked();
    if (!picked) return;
    this.pickup.set(null);
    this.commit(picked.item, picked.ids);
  }

  private commit(item: ProjectSwitcherItem, ids: readonly string[]): void {
    this.announce(this.reorderLabels().dropped, item, ids);
    this.lastMoved = item.id;
    if (!sameOrder(ids, movableIds(this.items()))) this.reorder.emit(ids);
    this.focusGrip(item.id);
  }

  private announce(template: string, item: ProjectSwitcherItem, ids: readonly string[]): void {
    this.announcement.set(
      fillReorderLabel(template, {
        label: item.label,
        position: ids.indexOf(item.id) + 1,
        total: ids.length,
      }),
    );
  }

  private focusGrip(id: string, onlyIfLost = false): void {
    const doc = this.hostEl.nativeElement.ownerDocument;
    const before = doc?.activeElement;
    afterNextRender(
      () => {
        const active = doc?.activeElement;
        const lost = !active || active === doc.body;
        if (!lost && (onlyIfLost || active !== before)) return;
        const grip = this.grips()[movableIds(this.ordered()).indexOf(id)]?.nativeElement;
        grip?.focus({ preventScroll: true });
        grip?.parentElement?.scrollIntoView({ block: 'nearest' });
      },
      { injector: this.injector },
    );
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
