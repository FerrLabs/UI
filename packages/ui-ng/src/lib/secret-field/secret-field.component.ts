import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { CopyIconComponent } from '../copy-icon/copy-icon.component';
import { mergeDescribedBy } from '../field/field-aria';
import {
  actionName,
  DEFAULT_SECRET_FIELD_LABELS,
  remaskSeconds,
  type SecretFieldLabels,
} from './secret-field.model';

const COPIED_RESET_MS = 1600;
const TICK_MS = 1000;

let nextId = 0;

@Component({
  selector: 'flr-secret-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyIconComponent],
  host: {
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
  },
  templateUrl: './secret-field.component.html',
  styleUrl: './secret-field.component.css',
})
export class SecretFieldComponent {
  readonly value = input<string | null>(null);
  readonly ariaLabel = input.required<string>({ alias: 'aria-label' });
  readonly inputId = input<string | null>(null, { alias: 'id' });
  readonly revealSeconds = input<number>(30);
  readonly error = input<string | null>(null);
  readonly labels = input<Partial<SecretFieldLabels>>({});

  readonly valueRequest = output<void>();
  readonly revealedChange = output<boolean>();
  readonly copied = output<void>();

  protected readonly uid = `flr-secret-${nextId++}`;
  protected readonly remaining = signal(0);
  protected readonly justCopied = signal(false);
  protected readonly copyFailed = signal(false);
  protected readonly announcement = signal('');
  private readonly wantsReveal = signal(false);
  private readonly wantsCopy = signal(false);

  private readonly document = inject(DOCUMENT);
  private readonly control = viewChild<ElementRef<HTMLInputElement>>('control');
  private lastRevealed = false;
  private remaskTimer: ReturnType<typeof setInterval> | null = null;
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly text = computed<SecretFieldLabels>(() => ({
    ...DEFAULT_SECRET_FIELD_LABELS,
    ...this.labels(),
  }));

  protected readonly revealed = computed(() => this.wantsReveal() && this.value() !== null);

  protected readonly loading = computed(
    () =>
      (this.wantsReveal() || this.wantsCopy()) && this.value() === null && this.error() === null,
  );

  protected readonly shownValue = computed(() => (this.revealed() ? (this.value() ?? '') : ''));

  protected readonly toggleText = computed(() =>
    this.revealed() ? this.text().hide : this.text().show,
  );

  protected readonly toggleName = computed(() => actionName(this.toggleText(), this.ariaLabel()));

  protected readonly copyName = computed(() => actionName(this.text().copy, this.ariaLabel()));

  protected readonly message = computed(
    () => this.error() ?? (this.copyFailed() ? this.text().copyFailed : null),
  );

  protected readonly maskedId = `${this.uid}-masked`;
  protected readonly messageId = `${this.uid}-message`;

  protected readonly describedBy = computed(() => {
    if (this.message() !== null) return this.messageId;
    return this.revealed() ? null : this.maskedId;
  });

  constructor() {
    effect(() => {
      const value = this.value();
      const failed = this.error() !== null;
      untracked(() => this.settle(value, failed));
    });
    afterRenderEffect(() => {
      const describedBy = this.describedBy();
      const control = this.control()?.nativeElement;
      if (!control) return;
      const merged = mergeDescribedBy(
        control.getAttribute('aria-describedby'),
        [this.maskedId, this.messageId],
        describedBy,
      );
      if (merged) control.setAttribute('aria-describedby', merged);
      else control.removeAttribute('aria-describedby');
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopRemaskTimer();
      this.stopCopiedTimer();
    });
  }

  protected toggle(): void {
    if (this.loading()) return;
    if (this.revealed()) this.hide();
    else this.reveal();
  }

  protected copy(): void {
    if (this.loading()) return;
    const value = this.value();
    if (value !== null) {
      void this.write(value);
      return;
    }
    this.wantsCopy.set(true);
    this.valueRequest.emit();
  }

  protected selectAll(event: Event): void {
    if (this.revealed()) (event.target as HTMLInputElement).select();
  }

  private reveal(): void {
    const seconds = remaskSeconds(this.revealSeconds());
    this.wantsReveal.set(true);
    this.remaining.set(seconds);
    this.stopRemaskTimer();
    if (seconds > 0) this.remaskTimer = setInterval(() => this.tick(), TICK_MS);
    if (this.value() === null) this.valueRequest.emit();
    this.syncRevealed();
  }

  private hide(): void {
    this.stopRemaskTimer();
    this.remaining.set(0);
    this.wantsReveal.set(false);
    this.syncRevealed();
  }

  private tick(): void {
    const left = this.remaining() - 1;
    if (left <= 0) this.hide();
    else this.remaining.set(left);
  }

  private settle(value: string | null, failed: boolean): void {
    if (failed) this.wantsCopy.set(false);
    if (value === null && (failed || this.lastRevealed)) this.hide();
    if (value !== null && this.wantsCopy()) {
      this.wantsCopy.set(false);
      void this.write(value);
    }
    this.syncRevealed();
  }

  private syncRevealed(): void {
    const revealed = this.revealed();
    if (revealed === this.lastRevealed) return;
    this.lastRevealed = revealed;
    this.announcement.set(revealed ? this.text().shown(this.remaining()) : this.text().hidden);
    this.revealedChange.emit(revealed);
  }

  private async write(value: string): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    let ok = false;
    if (clipboard) {
      try {
        await clipboard.writeText(value);
        ok = true;
      } catch {
        ok = false;
      }
    }
    this.justCopied.set(ok);
    this.copyFailed.set(!ok);
    this.stopCopiedTimer();
    if (!ok) return;
    this.announcement.set(this.text().copied);
    this.copied.emit();
    this.copiedTimer = setTimeout(() => this.justCopied.set(false), COPIED_RESET_MS);
  }

  private stopRemaskTimer(): void {
    if (this.remaskTimer === null) return;
    clearInterval(this.remaskTimer);
    this.remaskTimer = null;
  }

  private stopCopiedTimer(): void {
    if (this.copiedTimer === null) return;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = null;
  }
}
