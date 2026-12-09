import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  Injector,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { FocusKeyManager, type FocusableOption } from '@angular/cdk/a11y';
import { OverlayModule, type ConnectedPosition } from '@angular/cdk/overlay';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { ModalComponent } from '../modal/modal.component';
import { SwitchComponent } from '../switch/switch.component';
import { LogoMarkComponent, type ProductSlug } from '../logo-mark/logo-mark.component';
import type { AppRailItem } from '../app-rail/app-rail.component';
import { markColorOnDark } from '../app-rail/mark-color';
import { ORG_HUB } from './entitled-apps';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { enterPanelOnTab, leavePanelOnTab } from '../overlay/panel-tab';

const PANEL_MIN_WIDTH = 244;

let panelCount = 0;

function nextPanelId(): number {
  panelCount += 1;
  return panelCount;
}

const PRODUCT_SLUGS: ReadonlySet<string> = new Set<ProductSlug>([
  'ferrflow',
  'ferrvault',
  'ferrtrack',
  'ferrgrowth',
  'ferragents',
  'ferrfleet',
  'ferrlens',
  'ferrmail',
  'ferrlabs',
]);

@Component({
  selector: 'flr-app-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    LogoMarkComponent,
    ModalComponent,
    SwitchComponent,
    ButtonComponent,
    FormsModule,
    OverlayModule,
  ],
  templateUrl: './app-switcher.component.html',
  styleUrls: ['../overlay/cdk-overlay.css', './app-switcher.component.css'],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'close()',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class AppSwitcherComponent {
  readonly items = input.required<readonly AppRailItem[]>();
  readonly current = input<string | null>(null);
  readonly caption = input('Switch app');
  readonly listLabel = input('Your apps');
  readonly collapsed = input(false);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly customizeLabel = input('Customize apps');
  readonly customizeHint = input(
    'Pick the apps this menu shows. FerrLabs always stays, it holds your account.',
  );
  readonly doneLabel = input('Done');
  readonly hidden = model<readonly string[]>([]);

  readonly selected = output<AppRailItem>();

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly shell = inject(SHELL_CONTEXT, { optional: true });
  private readonly injector = inject(Injector);
  private readonly rows = viewChildren<ElementRef<HTMLAnchorElement>>('row');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');

  protected readonly compact = computed(
    () => this.collapsed() || (this.shell?.collapsed() ?? false),
  );

  protected readonly panelId = `flr-as-list-${nextPanelId()}`;
  protected readonly open = signal(false);
  protected readonly customizing = signal(false);
  private readonly originWidth = signal(0);

  protected readonly panelWidth = computed(() =>
    this.compact() ? PANEL_MIN_WIDTH : Math.max(this.originWidth(), PANEL_MIN_WIDTH),
  );

  protected readonly positions = computed<ConnectedPosition[]>(() =>
    this.compact()
      ? [{ originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top' }]
      : [{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }],
  );

  protected readonly visibleItems = computed(() => {
    const hidden = new Set(this.hidden());
    const current = this.current();
    return this.items().filter(
      (item) => item.id === ORG_HUB || item.id === current || !hidden.has(item.id),
    );
  });

  protected readonly currentItem = computed<AppRailItem | null>(() => {
    const id = this.current();
    return this.items().find((item) => item.id === id) ?? null;
  });

  protected readonly triggerLabel = computed(() => {
    const label = this.ariaLabel();
    if (label) return label;
    const item = this.currentItem();
    if (item && !this.compact()) return null;
    return item ? `${this.caption()}, ${item.label}` : this.caption();
  });

  private readonly optionsByRow = new WeakMap<ElementRef<HTMLAnchorElement>, FocusableOption>();

  private readonly options = computed<FocusableOption[]>(() =>
    this.rows().map((row) => {
      const option = this.optionsByRow.get(row) ?? {
        focus: () => row.nativeElement.focus(),
        getLabel: () => this.visibleItems()[this.rows().indexOf(row)]?.label ?? '',
      };
      this.optionsByRow.set(row, option);
      return option;
    }),
  );

  private readonly keyManager = new FocusKeyManager(this.options, this.injector)
    .withWrap()
    .withHomeAndEnd()
    .withTypeAhead();

  protected toggle(): void {
    this.keyManager.updateActiveItem(-1);
    this.originWidth.set(this.host.nativeElement.offsetWidth || 0);
    this.open.update((open) => !open);
  }

  private owns(node: Node): boolean {
    return (
      this.host.nativeElement.contains(node) ||
      (this.panelRef()?.nativeElement.contains(node) ?? false)
    );
  }

  protected close(): void {
    if (!this.open()) return;
    const doc = this.host.nativeElement.ownerDocument;
    const active = doc.activeElement;
    const heldFocus = active instanceof Node && this.owns(active);
    this.open.set(false);
    if (heldFocus) this.trigger().nativeElement.focus();
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.open()) return;
    const next = event.relatedTarget;
    if (next instanceof Node && !this.owns(next)) this.open.set(false);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.open()) enterPanelOnTab(event, this.panelRef()?.nativeElement);
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const panel = this.panelRef()?.nativeElement;
    if (panel && leavePanelOnTab(event, panel, this.trigger().nativeElement)) {
      this.open.set(false);
      return;
    }
    this.onKeydown(event);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.open()) this.keyManager.onKeydown(event);
  }

  protected onRowFocus(index: number): void {
    this.keyManager.updateActiveItem(index);
  }

  protected onSelect(item: AppRailItem): void {
    this.close();
    this.selected.emit(item);
  }

  protected openCustomize(): void {
    this.close();
    this.customizing.set(true);
  }

  protected isLocked(item: AppRailItem): boolean {
    return item.id === ORG_HUB;
  }

  protected isShown(item: AppRailItem): boolean {
    return this.isLocked(item) || !this.hidden().includes(item.id);
  }

  protected setShown(item: AppRailItem, shown: boolean): void {
    const next = this.hidden().filter((id) => id !== item.id);
    this.hidden.set(shown ? next : [...next, item.id]);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target;
    const inside = target instanceof Node && this.owns(target);
    const followedFooterLink = target instanceof Element && !!target.closest('.flr-as__footer a');
    if (!inside || followedFooterLink) this.close();
  }

  protected markColor(item: AppRailItem): string {
    return markColorOnDark(item.accent);
  }

  protected glyph(item: AppRailItem): ProductSlug {
    if (item.product) return item.product;
    return PRODUCT_SLUGS.has(item.id) ? (item.id as ProductSlug) : 'ferrlabs';
  }
}
