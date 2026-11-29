import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'flr-theme';

const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly window = isPlatformBrowser(inject(PLATFORM_ID))
    ? this.document.defaultView
    : null;
  private readonly systemDark = signal(false);
  private readonly stored = signal<ThemePreference>(this.read());

  readonly preference = this.stored.asReadonly();
  readonly resolved = computed<ResolvedTheme>(() => {
    const preference = this.stored();
    if (preference !== 'system') return preference;
    return this.systemDark() ? 'dark' : 'light';
  });

  constructor() {
    const query = this.window?.matchMedia?.('(prefers-color-scheme: dark)');
    if (query) {
      this.systemDark.set(query.matches);
      const follow = (event: MediaQueryListEvent) => {
        this.systemDark.set(event.matches);
        this.apply();
      };
      query.addEventListener('change', follow);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', follow));
    }
    this.apply();
  }

  setPreference(preference: ThemePreference): void {
    this.stored.set(preference);
    this.apply();
    try {
      this.window?.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      return;
    }
  }

  private read(): ThemePreference {
    try {
      const value = this.window?.localStorage.getItem(THEME_STORAGE_KEY);
      return PREFERENCES.find((preference) => preference === value) ?? 'system';
    } catch {
      return 'system';
    }
  }

  private apply(): void {
    if (!this.window) return;
    const root = this.document.documentElement;
    if (this.resolved() === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
  }
}
