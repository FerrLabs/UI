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
  styleUrls: ['../overlay/cdk-overlay.css', './project-switcher.component.css'],
  imports: [SiteCardComponent, IconPlayDirective, IconMarkupDirective, OverlayModule],
  host: {
    '(document:mousedown)': 'onDocumentDown($event)',
    '(document:keydown.escape)': 'close()',
    '(focusout)': 'onFocusOut($event)',
    '[attr.title]': 'null',
    '[class.flr-ps--brand]': "variant() === 'brand'",
    '[class.flr-ps--compact]': 'compact()',
  },
  templateUrl: './project-switcher.component.html',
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
