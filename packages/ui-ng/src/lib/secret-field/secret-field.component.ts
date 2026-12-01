import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { CopyIconComponent } from '../copy-icon/copy-icon.component';
import { mergeDescribedBy } from '../field/field-aria';
import { SpinnerComponent } from '../spinner/spinner.component';
import {
  actionName,
  DEFAULT_SECRET_FIELD_LABELS,
  MASK_DOTS,
  remaskSeconds,
  type SecretFieldLabels,
  secondsUntil,
} from './secret-field.model';

const COPIED_RESET_MS = 1600;
const TICK_MS = 250;
const ANNOUNCE_DELAY_MS = 100;
const WARNING_SECONDS = 5;

let nextId = 0;

@Component({
  selector: 'flr-secret-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopyIconComponent, SpinnerComponent],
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
  protected readonly maskDots = MASK_DOTS;
  protected readonly remaining = signal(0);
  protected readonly counting = signal(false);
  protected readonly clipped = signal(false);
  protected readonly justCopied = signal(false);
  protected readonly copyFailed = signal(false);
  protected readonly announcement = signal('');
  private readonly wantsReveal = signal(false);
  private readonly wantsCopy = signal(false);

  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly control = viewChild<ElementRef<HTMLInputElement>>('control');
  private lastRevealed = false;
  private focused = false;
  private warned = false;
  private deadline: number | null = null;
  private remaskTimer: ReturnType<typeof setInterval> | null = null;
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;
  private announceTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly text = computed<Required<SecretFieldLabels>>(() => ({
    ...DEFAULT_SECRET_FIELD_LABELS,
    ...this.labels(),
  }));

  protected readonly revealed = computed(() => this.wantsReveal() && this.value() !== null);

  private readonly waiting = computed(() => this.value() === null && this.error() === null);

  protected readonly revealLoading = computed(() => this.wantsReveal() && this.waiting());

  protected readonly copyLoading = computed(() => this.wantsCopy() && this.waiting());

  protected readonly loading = computed(() => this.revealLoading() || this.copyLoading());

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
  protected readonly keptId = `${this.uid}-kept`;
  protected readonly messageId = `${this.uid}-message`;

  protected readonly describedBy = computed(() => {
    if (this.message() !== null) return this.messageId;
    if (!this.revealed()) return this.maskedId;
    return remaskSeconds(this.revealSeconds()) > 0 ? this.keptId : null;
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
        [this.maskedId, this.keptId, this.messageId],
        describedBy,
      );
      if (merged) control.setAttribute('aria-describedby', merged);
      else control.removeAttribute('aria-describedby');
    });
    afterRenderEffect(() => {
      this.shownValue();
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

    const view = this.document.defaultView;
    const onVisibilityChange = () => {
      if (this.document.visibilityState === 'hidden') this.hide();
    };
    const onPageHide = () => this.hide();
    this.document.addEventListener('visibilitychange', onVisibilityChange);
    view?.addEventListener('pagehide', onPageHide);
    destroyRef.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisibilityChange);
      view?.removeEventListener('pagehide', onPageHide);
      this.stopRemaskTimer();
      this.stopCopiedTimer();
      this.stopAnnounceTimer();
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
    this.announce(this.text().loading);
    this.valueRequest.emit();
  }

  protected onControlFocus(event: Event): void {
    this.focused = true;
    if (!this.revealed()) return;
    (event.target as HTMLInputElement).select();
    this.holdCountdown();
  }

  protected onControlBlur(): void {
    this.focused = false;
    if (this.revealed()) this.startCountdown();
  }

  protected measure(): void {
    const control = this.control()?.nativeElement;
    if (!control) return;
    this.clipped.set(control.scrollLeft + control.clientWidth < control.scrollWidth - 1);
  }

  private reveal(): void {
    this.wantsReveal.set(true);
    this.startCountdown();
    if (this.value() === null) {
      this.announce(this.text().loading);
      this.valueRequest.emit();
    }
    this.syncRevealed();
  }

  private hide(): void {
    this.stopRemaskTimer();
    this.remaining.set(0);
    this.wantsReveal.set(false);
    this.copyFailed.set(false);
    this.syncRevealed();
  }

  private startCountdown(): void {
    const seconds = remaskSeconds(this.revealSeconds());
    this.stopRemaskTimer();
    this.remaining.set(seconds);
    this.warned = false;
    if (seconds === 0 || this.focused) return;
    this.deadline = Date.now() + seconds * 1000;
    this.counting.set(true);
    this.remaskTimer = setInterval(() => this.tick(), TICK_MS);
  }

  private holdCountdown(): void {
    this.stopRemaskTimer();
    this.remaining.set(remaskSeconds(this.revealSeconds()));
  }

  private tick(): void {
    if (this.deadline === null) return;
    const left = secondsUntil(this.deadline, Date.now());
    if (left <= 0) {
      this.hide();
      return;
    }
    this.remaining.set(left);
    if (this.warned || left > WARNING_SECONDS) return;
    this.warned = true;
    if (this.revealed() && remaskSeconds(this.revealSeconds()) > WARNING_SECONDS) {
      this.announce(this.text().hidesSoon(left));
    }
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
    if (revealed) this.startCountdown();
    this.announce(revealed ? this.text().shown(this.remaining()) : this.text().hidden);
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
    if (!ok) {
      this.revealForManualCopy();
      return;
    }
    this.announce(this.text().copied);
    this.copied.emit();
    this.copiedTimer = setTimeout(() => this.justCopied.set(false), COPIED_RESET_MS);
  }

  private revealForManualCopy(): void {
    if (!this.revealed()) this.reveal();
    afterNextRender(() => this.control()?.nativeElement.focus(), { injector: this.injector });
  }

  private announce(message: string): void {
    this.stopAnnounceTimer();
    this.announcement.set('');
    this.announceTimer = setTimeout(() => this.announcement.set(message), ANNOUNCE_DELAY_MS);
  }

  private stopRemaskTimer(): void {
    this.deadline = null;
    this.counting.set(false);
    if (this.remaskTimer === null) return;
    clearInterval(this.remaskTimer);
    this.remaskTimer = null;
  }

  private stopCopiedTimer(): void {
    if (this.copiedTimer === null) return;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = null;
  }

  private stopAnnounceTimer(): void {
    if (this.announceTimer === null) return;
    clearTimeout(this.announceTimer);
    this.announceTimer = null;
  }
}
