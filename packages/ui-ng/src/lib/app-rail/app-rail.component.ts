import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconMarkupDirective } from '../icon/icon-markup.directive';
import { LogoMarkComponent, type ProductSlug } from '../logo-mark/logo-mark.component';
import {
  railAccent,
  railBadge,
  railGlyph,
  railItemLabel,
  railTipCaption,
  railVisual,
  sizedIcon,
  type AppRailAction,
  type AppRailItem,
  type AppRailVisual,
} from './app-rail-item';
import { avatarInk } from './avatar-ink';
import { markColorOnDark } from './mark-color';

export type { AppRailAction, AppRailAvatar, AppRailItem, AppRailStatus } from './app-rail-item';

@Component({
  selector: 'flr-app-rail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LogoMarkComponent, IconMarkupDirective],
  templateUrl: './app-rail.component.html',
  styleUrl: './app-rail.component.css',
})
export class AppRailComponent {
  readonly items = input<readonly AppRailItem[]>([]);
  readonly actions = input<readonly AppRailAction[]>([]);
  readonly current = input<string | null>(null);
  readonly ariaLabel = input('Products');

  readonly selected = output<AppRailItem>();
  readonly actionSelected = output<AppRailAction>();

  protected visual(item: AppRailItem): AppRailVisual {
    return railVisual(item);
  }

  protected glyph(item: AppRailItem): ProductSlug {
    return railGlyph(item);
  }

  protected markColor(item: AppRailItem): string {
    return markColorOnDark(item.accent);
  }

  protected accent(item: AppRailItem): string {
    return railAccent(item);
  }

  protected ink(item: AppRailItem): string | null {
    if (!item.avatar) return null;
    return item.status === 'warning' ? '#ffffff' : avatarInk(item.avatar.color);
  }

  protected badge(item: AppRailItem): string | null {
    return railBadge(item);
  }

  protected tipCaption(item: AppRailItem): string | null {
    return railTipCaption(item);
  }

  protected icon(markup: string): string {
    return sizedIcon(markup, 20);
  }

  protected hasVisibleText(item: AppRailItem): boolean {
    return railVisual(item) === 'avatar' || railBadge(item) !== null;
  }

  protected itemLabel(item: AppRailItem): string {
    return railItemLabel(item);
  }

  protected onSelect(item: AppRailItem): void {
    this.selected.emit(item);
  }

  protected onAction(action: AppRailAction): void {
    this.actionSelected.emit(action);
  }
}
