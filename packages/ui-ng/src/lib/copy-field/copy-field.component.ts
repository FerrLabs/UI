import { Clipboard } from '@angular/cdk/clipboard';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { injectLiveAnnouncer } from '../a11y/live-announcer';
import { CopyIconComponent } from '../copy-icon/copy-icon.component';
import { mergeDescribedBy } from '../field/field-aria';
import { actionName } from '../value-box/action-name';
import { isClipped } from '../value-box/clipped';
import { type CopyFieldLabels, resolveCopyFieldLabels } from './copy-field.model';

const COPIED_RESET_MS = 1600;

let nextId = 0;

@Component({
  selector: 'flr-copy-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyIconComponent],
  host: {
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
  },
  templateUrl: './copy-field.component.html',
  styleUrls: ['../value-box/value-box.css', './copy-field.component.css'],
})
export class CopyFieldComponent {
  readonly value = input.required<string>();
  readonly ariaLabel = input.required<string>({ alias: 'aria-label' });
  readonly id = input<string | null>(null);
  readonly labels = input<Partial<CopyFieldLabels>>({});

  readonly copied = output<void>();

  protected readonly messageId = `flr-copy-field-${nextId++}-message`;
  protected readonly clipped = signal(false);
  protected readonly justCopied = signal(false);
  protected readonly copyFailed = signal(false);

  private readonly liveAnnouncer = injectLiveAnnouncer();
  private readonly clipboard = inject(Clipboard);
  private readonly control = viewChild<ElementRef<HTMLInputElement>>('control');
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly text = computed(() => resolveCopyFieldLabels(this.labels()));

  protected readonly empty = computed(() => this.value() === '');

  protected readonly copyName = computed(() => actionName(this.text().copy, this.ariaLabel()));

  protected readonly message = computed(() => (this.copyFailed() ? this.text().copyFailed : null));

  protected readonly describedBy = computed(() =>
    this.message() === null ? null : this.messageId,
  );

  constructor() {
    afterRenderEffect(() => {
      const describedBy = this.describedBy();
      const control = this.control()?.nativeElement;
      if (!control) return;
      const merged = mergeDescribedBy(
        control.getAttribute('aria-describedby'),
        [this.messageId],
        describedBy,
      );
      if (merged) control.setAttribute('aria-describedby', merged);
      else control.removeAttribute('aria-describedby');
    });
    afterRenderEffect(() => {
      this.value();
      this.measure();
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const control = this.control()?.nativeElement;
      if (!control) return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(control);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => this.stopCopiedTimer());
  }

  protected copy(): void {
    if (this.empty()) return;
    const ok = this.clipboard.copy(this.value());
    this.justCopied.set(ok);
    this.copyFailed.set(!ok);
    this.stopCopiedTimer();
    if (!ok) return;
    void this.liveAnnouncer.announce(this.text().copied, 'polite');
    this.copied.emit();
    this.copiedTimer = setTimeout(() => this.justCopied.set(false), COPIED_RESET_MS);
  }

  protected selectAll(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  protected measure(): void {
    const control = this.control()?.nativeElement;
    if (!control) return;
    this.clipped.set(isClipped(control));
  }

  private stopCopiedTimer(): void {
    if (this.copiedTimer === null) return;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = null;
  }
}
