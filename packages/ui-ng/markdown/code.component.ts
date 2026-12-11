import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  AfterViewChecked,
  AfterViewInit,
  OnDestroy,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ansiToHtml, stripAnsi } from './ansi';
import { highlightCode } from './highlight';

const COPIED_RESET_MS = 1600;
const FOLLOW_TOLERANCE_PX = 4;

function isAtBottom(el: HTMLElement): boolean {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= FOLLOW_TOLERANCE_PX;
}

export type CodeFormat = 'text' | 'ansi';
export type CodeVariant = 'code' | 'output';

export interface CodeLabels {
  readonly copy: string;
  readonly copied: string;
  readonly copyCode: string;
  readonly copyOutput: string;
  readonly copyFailed: string;
  readonly empty: string;
  readonly copiedToClipboard: string;
  readonly output: string;
  readonly wrap: string;
  readonly outputRegion: string;
  readonly codeRegion: (language: string) => string;
  readonly showMore: (count: number) => string;
  readonly showFewer: string;
}

const DEFAULT_LABELS: CodeLabels = {
  copy: 'Copy',
  copied: 'Copied',
  copyCode: 'Copy code',
  copyOutput: 'Copy output',
  copyFailed: 'Copy failed',
  empty: 'No output',
  copiedToClipboard: 'Copied to clipboard',
  output: 'Output',
  wrap: 'Wrap',
  outputRegion: 'Tool output',
  codeRegion: (language) => `${language} code`,
  showMore: (count) => `Show ${count} more ${count === 1 ? 'line' : 'lines'}`,
  showFewer: 'Show fewer lines',
};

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
export class CodeComponent implements AfterViewInit, AfterViewChecked, OnDestroy {
  readonly code = input.required<string>();
  readonly language = input<string>();
  readonly format = input<CodeFormat>('text');
  readonly variant = input<CodeVariant>('code');
  readonly maxLines = input<number | undefined>(undefined);
  readonly wrap = input(false);
  readonly wrapToggle = input(false);
  readonly lineNumbers = input(false);
  readonly maxHeight = input<string | undefined>(undefined);
  readonly name = input<string>();
  readonly labels = input<Partial<CodeLabels>>({});

  private readonly document = inject(DOCUMENT);
  private resetTimer: ReturnType<typeof setTimeout> | undefined;
  private following: boolean | undefined;
  private followedLength = 0;
  private resizeObserver: ResizeObserver | undefined;
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');

  protected readonly resolvedLabels = computed<CodeLabels>(() => ({
    ...DEFAULT_LABELS,
    ...this.labels(),
  }));

  protected readonly wrapped = linkedSignal(() => this.wrap() && !this.lineNumbers());
  protected readonly expanded = signal(false);
  protected readonly copied = signal(false);
  protected readonly copyFailed = signal(false);
  protected readonly scrollable = signal(false);

  protected readonly plain = computed(() =>
    this.format() === 'ansi' ? stripAnsi(this.code()) : this.code(),
  );
  protected readonly lines = computed(() => {
    const lines = this.code().split('\n');
    if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
    return lines;
  });
  protected readonly empty = computed(() => this.variant() === 'output' && this.code() === '');
  protected readonly totalLines = computed(() => this.lines().length);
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
    this.collapsed() ? this.lines().slice(0, this.limit()).join('\n') : this.code(),
  );
  protected readonly html = computed(() => {
    const code = this.visibleCode();
    return this.format() === 'ansi' ? ansiToHtml(code) : highlightCode(code, this.language());
  });
  protected readonly gutter = computed(() => {
    if (!this.lineNumbers()) return '';
    return Array.from({ length: this.shownLines() }, (_, i) => String(i + 1)).join('\n');
  });
  protected readonly gutterWidth = computed(
    () => `${Math.max(3, String(this.shownLines()).length)}ch`,
  );
  protected readonly label = computed(() => this.language()?.trim() || 'text');
  protected readonly headerLabel = computed(() =>
    this.variant() === 'output' ? this.resolvedLabels().output : this.label(),
  );
  protected readonly regionName = computed(() => {
    const name = this.name()?.trim();
    if (name) return name;
    const labels = this.resolvedLabels();
    return this.variant() === 'output' ? labels.outputRegion : labels.codeRegion(this.label());
  });
  protected readonly toggleLabel = computed(() =>
    this.collapsed()
      ? this.resolvedLabels().showMore(this.hiddenLines())
      : this.resolvedLabels().showFewer,
  );
  protected readonly copyText = computed(() => {
    const labels = this.resolvedLabels();
    if (this.copyFailed()) return labels.copyFailed;
    return this.copied() ? labels.copied : labels.copy;
  });
  protected readonly copyAriaLabel = computed(() =>
    this.variant() === 'output' ? this.resolvedLabels().copyOutput : this.resolvedLabels().copyCode,
  );
  protected readonly announcement = computed(() => {
    const labels = this.resolvedLabels();
    if (this.copyFailed()) return labels.copyFailed;
    return this.copied() ? labels.copiedToClipboard : '';
  });

  protected onScroll(event: Event): void {
    this.following = isAtBottom(event.target as HTMLElement);
  }

  ngAfterViewInit(): void {
    const el = this.body()?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(() => this.measure(el));
    this.resizeObserver.observe(el);
    const pre = el.querySelector('pre');
    if (pre) this.resizeObserver.observe(pre);
  }

  ngAfterViewChecked(): void {
    const el = this.body()?.nativeElement;
    if (!el) return;
    if (this.maxHeight()) this.syncScroll(el);
    this.measure(el);
  }

  protected measure(el: HTMLElement): void {
    const overflows = el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth;
    if (overflows !== this.scrollable()) this.scrollable.set(overflows);
  }

  protected syncScroll(el: HTMLElement): void {
    const length = this.code().length;
    this.following ??= isAtBottom(el);
    if (this.following && length > this.followedLength) el.scrollTop = el.scrollHeight;
    this.followedLength = length;
  }

  protected toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }

  protected toggleWrap(): void {
    this.wrapped.update((value) => !value);
  }

  protected async copy(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    let ok = false;
    if (clipboard) {
      try {
        await clipboard.writeText(this.plain());
        ok = true;
      } catch {
        ok = false;
      }
    }
    this.copied.set(ok);
    this.copyFailed.set(!ok);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => {
      this.copied.set(false);
      this.copyFailed.set(false);
    }, COPIED_RESET_MS);
  }

  ngOnDestroy(): void {
    clearTimeout(this.resetTimer);
    this.resizeObserver?.disconnect();
  }
}
