import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonComponent } from '../button/button.component';
import { DrawerComponent } from '../drawer/drawer.component';
import { GLYPHS_16 } from '../icon/glyphs';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { LogoMarkComponent, type ProductSlug } from '../logo-mark/logo-mark.component';
import {
  railBadge,
  railGlyph,
  railVisual,
  sizedIcon,
  type AppRailAction,
  type AppRailItem,
  type AppRailVisual,
} from './app-rail-item';
import { avatarInk } from './avatar-ink';

@Component({
  selector: 'flr-app-rail-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    DrawerComponent,
    ButtonComponent,
    LogoMarkComponent,
    IconMarkupDirective,
  ],
  templateUrl: './app-rail-sheet.component.html',
  styleUrl: './app-rail-sheet.component.css',
})
export class AppRailSheetComponent {
  readonly items = input.required<readonly AppRailItem[]>();
  readonly actions = input<readonly AppRailAction[]>([]);
  readonly current = input<string | null>(null);
  readonly title = input('Switch');
  readonly closeLabel = input('Close');

  readonly selected = output<AppRailItem>();
  readonly actionSelected = output<AppRailAction>();

  protected readonly glyphs = GLYPHS_16;
  protected readonly open = signal(false);

  protected readonly currentItem = computed(
    () => this.items().find((item) => item.id === this.current()) ?? null,
  );

  protected readonly triggerLabel = computed(() => {
    const item = this.currentItem();
    return item ? `${this.title()}, current: ${item.label}` : this.title();
  });

  protected visual(item: AppRailItem): AppRailVisual {
    return railVisual(item);
  }

  protected glyph(item: AppRailItem): ProductSlug {
    return railGlyph(item);
  }

  protected ink(item: AppRailItem): string | null {
    return item.avatar ? avatarInk(item.avatar.color) : null;
  }

  protected badge(item: AppRailItem): string | null {
    return railBadge(item);
  }

  protected badgeSuffix(item: AppRailItem): string | null {
    const badge = railBadge(item);
    const label = item.badgeLabel;
    if (!badge || !label) return null;
    return label.startsWith(badge) ? label.slice(badge.length) : `, ${label}`;
  }

  protected icon(markup: string): string {
    return sizedIcon(markup, 16);
  }

  protected onSelect(item: AppRailItem): void {
    this.open.set(false);
    this.selected.emit(item);
  }

  protected onAction(action: AppRailAction): void {
    this.open.set(false);
    this.actionSelected.emit(action);
  }
}
