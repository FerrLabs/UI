export interface UserMenuLabels {
  readonly theme: string;
  readonly system: string;
  readonly light: string;
  readonly dark: string;
  readonly language: string;
}

export const DEFAULT_USER_MENU_LABELS: UserMenuLabels = {
  theme: 'Theme',
  system: 'System',
  light: 'Light',
  dark: 'Dark',
  language: 'Language',
};
