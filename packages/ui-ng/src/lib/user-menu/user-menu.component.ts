import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { AvatarComponent } from '../avatar/avatar.component';
import { isTrustedIconMarkup } from '../icon/icon-markup';
import { MenuComponent, MenuItemComponent, MenuSeparatorComponent } from '../menu/menu.component';
import { SHELL_CONTEXT } from '../shell/shell-context';
import { USER_MENU_GLYPHS } from './user-menu-glyphs';
import { UserMenuThemeComponent } from './user-menu-theme.component';
import { DEFAULT_USER_MENU_LABELS, type UserMenuLabels } from './user-menu.labels';

export interface UserMenuItem {
  readonly id?: string;
  readonly label: string;
  readonly href?: string;
  readonly icon?: string;
  readonly shortcut?: string;
  readonly danger?: boolean;
  readonly separatorAbove?: boolean;
}

export interface UserMenuLocale {
  readonly code: string;
  readonly label: string;
}

type UserMenuRow =
  | { readonly kind: 'theme' | 'language'; readonly key: string; readonly separatorAbove: boolean }
  | {
      readonly kind: 'item';
      readonly key: string;
      readonly separatorAbove: boolean;
      readonly item: UserMenuItem;
      readonly icon: SafeHtml | null;
    };

@Component({
  selector: 'flr-user-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MenuComponent,
    MenuItemComponent,
    MenuSeparatorComponent,
    AvatarComponent,
    UserMenuThemeComponent,
  ],
  host: {
    '[class.flr-um--rail]': 'inRail',
  },
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.css',
})
export class UserMenuComponent {
  readonly name = input.required<string>();
  readonly email = input<string | null>(null);
  readonly avatarSrc = input<string | null>(null);
  readonly accent = input<string | null>(null);
  readonly items = input<readonly UserMenuItem[]>([]);
  readonly showName = input(true);
  readonly locales = input<readonly UserMenuLocale[]>([]);
  readonly locale = input<string | null>(null);
  readonly labels = input<Partial<UserMenuLabels>>({});

  readonly select = output<UserMenuItem>();
  readonly localeChange = output<string>();

  private readonly sanitizer = inject(DomSanitizer);
  private readonly injector = inject(Injector);
  private readonly shell = inject(SHELL_CONTEXT, { optional: true });
  protected readonly inRail = this.shell !== null;
  protected readonly compact = computed(() => this.shell?.collapsed() ?? false);
  protected readonly nameShown = computed(() => (this.inRail ? !this.compact() : this.showName()));

  protected readonly open = signal(false);
  protected readonly view = signal<'main' | 'language'>('main');
  protected readonly returned = signal(false);
  protected readonly text = computed(() => ({ ...DEFAULT_USER_MENU_LABELS, ...this.labels() }));
  protected readonly currentLocale = computed(
    () => this.locales().find((option) => option.code === this.locale()) ?? null,
  );
  protected readonly rows = computed<readonly UserMenuRow[]>(() => {
    const items = this.items();
    const main = items.filter((item) => !item.danger);
    const danger = items.filter((item) => item.danger);
    return [
      ...main.map((item, index) => this.itemRow(item, index > 0 && !!item.separatorAbove)),
      { kind: 'theme', key: 'flr-theme', separatorAbove: main.length > 0 },
      ...(this.locales().length > 0
        ? [{ kind: 'language', key: 'flr-language', separatorAbove: false } as const]
        : []),
      ...danger.map((item, index) => this.itemRow(item, index === 0 || !!item.separatorAbove)),
    ];
  });
  protected readonly glyphs = {
    globe: this.sanitizer.bypassSecurityTrustHtml(USER_MENU_GLYPHS.globe),
    chevronRight: this.sanitizer.bypassSecurityTrustHtml(USER_MENU_GLYPHS.chevronRight),
    chevronLeft: this.sanitizer.bypassSecurityTrustHtml(USER_MENU_GLYPHS.chevronLeft),
    check: this.sanitizer.bypassSecurityTrustHtml(USER_MENU_GLYPHS.check),
  };

  private readonly menu = viewChild(MenuComponent);
  private readonly languageRow = viewChild<MenuItemComponent>('languageRow');
  private readonly localeRows = viewChildren<MenuItemComponent>('localeRow');

  protected trustedIcon(markup: string | undefined): SafeHtml | null {
    return markup && isTrustedIconMarkup(markup)
      ? this.sanitizer.bypassSecurityTrustHtml(markup)
      : null;
  }

  protected onOpenChange(open: boolean): void {
    this.open.set(open);
    if (!open) {
      this.view.set('main');
      this.returned.set(false);
    }
  }

  protected showLanguages(): void {
    this.view.set('language');
    this.focusOnceRendered(() => this.localeRows()[0]);
  }

  protected showMain(): void {
    this.view.set('main');
    this.returned.set(true);
    this.focusOnceRendered(() => this.languageRow());
  }

  protected chooseLocale(code: string): void {
    if (code !== this.locale()) {
      this.localeChange.emit(code);
    }
    this.showMain();
  }

  protected onEscape(event: Event): void {
    if (this.view() === 'main') return;
    event.stopPropagation();
    this.showMain();
  }

  private itemRow(item: UserMenuItem, separatorAbove: boolean): UserMenuRow {
    return {
      kind: 'item',
      key: `item:${item.id ?? item.label}`,
      separatorAbove,
      item,
      icon: this.trustedIcon(item.icon),
    };
  }

  private focusOnceRendered(target: () => MenuItemComponent | undefined): void {
    afterNextRender(
      () => {
        const row = target();
        if (!row) return;
        row.focus();
        this.menu()?.syncActiveItem(row);
      },
      { injector: this.injector },
    );
  }
}
