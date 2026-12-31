import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  type AnimationCallbackEvent,
} from '@angular/core';
import { SplitterComponent } from '../splitter/splitter.component';
import { isRtl, type SplitterSizeInput } from '../splitter/splitter-model';
import { SplitterPaneComponent } from '../splitter/splitter-pane.component';
import {
  CURRENT_ROW,
  FOCUSABLE,
  escapeAction,
  focusTarget,
  listDetailLayout,
  nextPhase,
  ownsEscape,
  type ListDetailPhase,
} from './list-detail-model';
import { resizeMotion } from './list-detail-motion';
import {
  ListDetailHeaderDirective,
  ListDetailPanelDirective,
  ListDetailPlaceholderDirective,
} from './list-detail-slots';

@Component({
  selector: 'flr-list-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, SplitterComponent, SplitterPaneComponent],
  templateUrl: './list-detail.component.html',
  styleUrl: './list-detail.component.css',
  host: {
    '[class.flr-list-detail--narrow]': 'narrow()',
    '(document:keydown.escape)': 'onEscape($event)',
    '(focusin)': 'rememberRow($event)',
    '(click)': 'rememberRow($event)',
  },
})
export class ListDetailComponent {
  readonly open = input(false, { transform: booleanAttribute });
  readonly expanded = model(false);
  readonly storageKey = input<string | null>(null);
  readonly stackBelow = input(720, { transform: numberAttribute });
  readonly listSize = input<SplitterSizeInput>('40%');
  readonly listMinSize = input<SplitterSizeInput>(280);
  readonly detailMinSize = input<SplitterSizeInput>(360);
  readonly listLabel = input('List');
  readonly detailLabel = input('Details');
  readonly closeLabel = input('Close');
  readonly backLabel = input('Back to list');
  readonly expandLabel = input('Expand');
  readonly restoreLabel = input('Restore');

  readonly closed = output<void>();

  protected readonly panel = contentChild(ListDetailPanelDirective);
  protected readonly header = contentChild(ListDetailHeaderDirective);
  protected readonly placeholder = contentChild(ListDetailPlaceholderDirective);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly listPane = viewChild('listPane', { read: ElementRef<HTMLElement> });
  private readonly asidePane = viewChild('asidePane', { read: ElementRef<HTMLElement> });
  private readonly region = viewChild<ElementRef<HTMLElement>>('region');
  private readonly width = signal<number | null>(null);
  private returnTarget: HTMLElement | null = null;
  private returnFocus = false;
  private exiting = false;
  private resizing: Animation[] = [];

  protected readonly phase = linkedSignal<boolean, ListDetailPhase>({
    source: this.open,
    computation: (open, previous) => nextPhase(open, previous?.value),
  });

  readonly narrow = computed(() => (this.width() ?? Infinity) < this.stackBelow());

  protected readonly layout = computed(() =>
    listDetailLayout({
      phase: this.phase(),
      narrow: this.narrow(),
      expanded: this.expanded(),
      hasPlaceholder: this.placeholder() !== undefined,
    }),
  );

  private readonly covered = computed(() => this.layout().listHidden && !this.narrow());

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.width.set(this.element.getBoundingClientRect().width);
      const observer = new ResizeObserver((entries) => {
        const entry = entries.at(-1);
        if (entry) this.width.set(entry.contentRect.width);
      });
      observer.observe(this.element);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    effect(() => {
      if (this.phase() !== 'closed') return;
      untracked(() => this.settle());
    });

    effect(() => {
      if (this.phase() !== 'leaving') return;
      untracked(() => this.beginLeave());
    });

    effect(() => {
      this.covered();
      untracked(() => this.animateResize());
    });

    effect(() => {
      if (!this.layout().listHidden || !this.open()) return;
      untracked(() => this.followFocusIntoPanel());
    });
  }

  protected requestClose(): void {
    const list = this.listPane()?.nativeElement;
    this.returnTarget = focusTarget(list?.querySelector(CURRENT_ROW) ?? null) ?? this.returnTarget;
    this.closed.emit();
  }

  protected toggleExpanded(): void {
    this.expanded.update((expanded) => !expanded);
  }

  protected onEscape(event: Event): void {
    if (event.defaultPrevented || !ownsEscape(event.target, this.element)) return;
    const action = escapeAction(this.open(), this.expanded(), this.narrow());
    if (action === null) return;
    event.preventDefault();
    if (action === 'restore') this.expanded.set(false);
    else this.requestClose();
  }

  protected rememberRow(event: Event): void {
    const target = event.target;
    if (!(target instanceof Element) || !this.listPane()?.nativeElement.contains(target)) return;
    this.returnTarget = target.closest<HTMLElement>(FOCUSABLE) ?? this.returnTarget;
  }

  protected leave(event: AnimationCallbackEvent): void {
    const panel = event.target as HTMLElement;
    this.exiting = true;
    panel.inert = true;
    panel.classList.add('flr-list-detail__panel--leaving');
    const exits = panel.getAnimations?.().map((animation) => animation.finished) ?? [];
    void Promise.allSettled(exits).then(() => {
      event.animationComplete();
      this.exiting = false;
      this.endLeave();
    });
  }

  private beginLeave(): void {
    const panel = this.region()?.nativeElement;
    const active = this.element.ownerDocument.activeElement;
    this.returnFocus =
      active === null || active === this.element.ownerDocument.body || !!panel?.contains(active);
    afterNextRender(
      () => {
        if (!this.exiting) this.endLeave();
      },
      { injector: this.injector },
    );
  }

  private endLeave(): void {
    if (this.phase() === 'leaving') this.phase.set('closed');
  }

  private settle(): void {
    this.expanded.set(false);
    if (!this.returnFocus) return;
    this.returnFocus = false;
    const target = this.returnTarget;
    afterNextRender(
      () => {
        if (target?.isConnected) target.focus();
      },
      { injector: this.injector },
    );
  }

  private animateResize(): void {
    if (this.width() === null) return;
    const first = this.asideEdge();
    afterNextRender(
      () => {
        for (const animation of this.resizing) animation.cancel();
        const view = this.element.ownerDocument.defaultView;
        const motion = resizeMotion({
          first,
          last: this.asideEdge(),
          listHidden: this.covered(),
          reducedMotion: view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
        });
        const targets = [
          [this.listPane(), motion?.list],
          [this.asidePane(), motion?.aside],
        ] as const;
        this.resizing = targets.flatMap(
          ([pane, keyframes]) =>
            (keyframes && pane?.nativeElement.animate?.(keyframes, motion?.options)) || [],
        );
      },
      { injector: this.injector },
    );
  }

  private asideEdge(): number | null {
    const pane = this.asidePane()?.nativeElement;
    if (!pane) return null;
    const rect = pane.getBoundingClientRect();
    return isRtl(getComputedStyle(pane).direction) ? rect.right : rect.left;
  }

  private followFocusIntoPanel(): void {
    const active = this.element.ownerDocument.activeElement;
    if (!active || !this.listPane()?.nativeElement.contains(active)) return;
    afterNextRender(() => this.region()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
