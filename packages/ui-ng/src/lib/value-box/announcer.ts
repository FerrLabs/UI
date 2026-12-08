import { signal, type Signal } from '@angular/core';

const ANNOUNCE_DELAY_MS = 100;

export class Announcer {
  private readonly text = signal('');
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly message: Signal<string> = this.text.asReadonly();

  announce(message: string): void {
    this.stop();
    this.text.set('');
    this.timer = setTimeout(() => this.text.set(message), ANNOUNCE_DELAY_MS);
  }

  stop(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
