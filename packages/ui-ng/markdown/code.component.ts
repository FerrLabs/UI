import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  AfterViewChecked,
  OnDestroy,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ansiToHtml, stripAnsi } from './ansi';
import { escapeHtml } from './escape-html';
import { highlightCode } from './highlight';

const COPIED_RESET_MS = 1600;
const FOLLOW_TOLERANCE_PX = 4;

export type CodeFormat = 'text' | 'ansi';
export type CodeVariant = 'code' | 'output';

@Component({
  selector: 'flr-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './code.component.html',
  styleUrls: ['./code-tokens.css', './code.component.css'],
  host: {
    class: 'flr-code',
    '[class.flr-code--output]': 'variant() === "output"',
    '[class.flr-code--wrap]': 'wrapped()',
    '[class.flr-code--numbered]': 'lineNumbers()',
  },
})
export class CodeComponent implements AfterViewChecked, OnDestroy {
  readonly code = input.required<string>();
  readonly language = input<string>();
  readonly format = input<CodeFormat>('text');
  readonly variant = input<CodeVariant>('code');
  readonly maxLines = input<number | undefined>(undefined);
  readonly wrap = input(false);
  readonly wrapToggle = input(false);
  readonly lineNumbers = input(false);
  readonly maxHeight = input<string | undefined>(undefined);

  private readonly document = inject(DOCUMENT);
  private resetTimer: ReturnType<typeof setTimeout> | undefined;
  private following = true;
  private readonly pre = viewChild<ElementRef<HTMLElement>>('body');

  protected readonly wrapped = linkedSignal(() => this.wrap());
  protected readonly expanded = signal(false);
  protected readonly copied = signal(false);

  protected readonly plain = computed(() =>
    this.format() === 'ansi' ? stripAnsi(this.code()) : this.code(),
  );
  protected readonly totalLines = computed(() => this.plain().split('\n').length);
  protected readonly limit = computed(() => {
    const max = this.maxLines();
    return max !== undefined && Number.isFinite(max) && max >= 1 ? Math.floor(max) : undefined;
  });
  protected readonly hiddenLines = computed(() => {
    const limit = this.limit();
    return limit === undefined ? 0 : Math.max(0, this.totalLines() - limit);
  });
  protected readonly collapsed = computed(() => this.hiddenLines() > 0 && !this.expanded());
  protected readonly shownLines = computed(() =>
    this.collapsed() ? (this.limit() ?? this.totalLines()) : this.totalLines(),
  );
  protected readonly visibleCode = computed(() =>
    this.collapsed() ? this.code().split('\n').slice(0, this.limit()).join('\n') : this.code(),
  );
  protected readonly html = computed(() => {
    const code = this.visibleCode();
    if (this.format() === 'ansi') return ansiToHtml(code);
    return this.language()?.trim() ? highlightCode(code, this.language()) : escapeHtml(code);
  });
  protected readonly gutter = computed(() => {
    if (!this.lineNumbers()) return '';
    return Array.from({ length: this.shownLines() }, (_, i) => String(i + 1)).join('\n');
  });
  protected readonly gutterWidth = computed(() => `${String(this.shownLines()).length}ch`);
  protected readonly label = computed(() => this.language()?.trim() || 'text');
  protected readonly regionName = computed(() =>
    this.variant() === 'output' ? 'Tool output' : `${this.label()} code`,
  );
  protected readonly toggleLabel = computed(() =>
    this.collapsed()
      ? `Show ${this.hiddenLines()} more ${this.hiddenLines() === 1 ? 'line' : 'lines'}`
      : 'Show fewer lines',
  );

  protected onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    this.following = el.scrollHeight - el.scrollTop - el.clientHeight <= FOLLOW_TOLERANCE_PX;
  }

  ngAfterViewChecked(): void {
    const el = this.pre()?.nativeElement;
    if (el && this.following && this.maxHeight()) el.scrollTop = el.scrollHeight;
  }

  protected toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }

  protected toggleWrap(): void {
    this.wrapped.update((value) => !value);
  }

  protected async copy(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) return;
    try {
      await clipboard.writeText(this.plain());
    } catch {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.copied.set(false), COPIED_RESET_MS);
  }

  ngOnDestroy(): void {
    clearTimeout(this.resetTimer);
  }
}
