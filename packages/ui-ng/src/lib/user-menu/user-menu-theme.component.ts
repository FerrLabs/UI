import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MENU_FOCUSABLE, MenuComponent, type MenuFocusable } from '../menu/menu.component';
import { SegmentedComponent, type SegmentedOption } from '../segmented/segmented.component';
import { ThemeService, type ThemePreference } from '../theme/theme.service';
import { USER_MENU_GLYPHS } from './user-menu-glyphs';
import type { UserMenuLabels } from './user-menu.labels';

const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const GLYPHS = {
  system: USER_MENU_GLYPHS.monitor,
  light: USER_MENU_GLYPHS.sun,
  dark: USER_MENU_GLYPHS.moon,
} as const satisfies Record<ThemePreference, string>;
const OWN_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

@Component({
  selector: 'flr-user-menu-theme',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SegmentedComponent],
  providers: [{ provide: MENU_FOCUSABLE, useExisting: forwardRef(() => UserMenuThemeComponent) }],
  templateUrl: './user-menu-theme.component.html',
  styleUrl: './user-menu-theme.component.css',
  host: {
    '(click)': '$event.stopPropagation()',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin()',
  },
})
export class UserMenuThemeComponent implements MenuFocusable {
  readonly labels = input.required<UserMenuLabels>();

  protected readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly menu = inject(MenuComponent, { optional: true });

  protected readonly moon = inject(DomSanitizer).bypassSecurityTrustHtml(USER_MENU_GLYPHS.moon);
  protected readonly options = computed<readonly SegmentedOption[]>(() => {
    const labels = this.labels();
    return PREFERENCES.map((value) => ({ value, label: labels[value], icon: GLYPHS[value] }));
  });

  focus(): void {
    this.host.nativeElement
      .querySelector<HTMLElement>('[role="menuitemradio"][tabindex="0"]')
      ?.focus();
  }

  disabled(): boolean {
    return false;
  }

  protected choose(value: string): void {
    const preference = PREFERENCES.find((candidate) => candidate === value);
    if (preference) {
      this.theme.setPreference(preference);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (OWN_KEYS.has(event.key)) {
      event.stopPropagation();
    }
  }

  protected onFocusin(): void {
    this.menu?.syncActiveItem(this);
  }
}
