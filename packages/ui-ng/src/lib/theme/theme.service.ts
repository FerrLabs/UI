import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

import {
  parseThemePreference,
  resolveTheme,
  THEME_DARK_QUERY,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from './theme-resolution';

export { THEME_STORAGE_KEY, type ResolvedTheme, type ThemePreference };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly window = isPlatformBrowser(inject(PLATFORM_ID))
    ? this.document.defaultView
    : null;
  private readonly systemDark = signal(false);
  private readonly stored = signal<ThemePreference>(this.read());

  readonly preference = this.stored.asReadonly();
  readonly resolved = computed<ResolvedTheme>(() => resolveTheme(this.stored(), this.systemDark()));

  constructor() {
    const query = this.window?.matchMedia?.(THEME_DARK_QUERY);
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
      return parseThemePreference(this.window?.localStorage.getItem(THEME_STORAGE_KEY));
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
