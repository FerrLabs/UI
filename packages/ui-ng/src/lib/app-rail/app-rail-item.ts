import type { ProductSlug } from '../logo-mark/logo-mark.component';

export type AppRailStatus = 'ok' | 'warning';

export interface AppRailAvatar {
  readonly initials: string;
  readonly color: string;
}

export interface AppRailItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly accent: string;
  readonly product?: ProductSlug;
  readonly meta?: string;
  readonly locked?: boolean;
  readonly newTab?: boolean;
  readonly avatar?: AppRailAvatar;
  readonly icon?: string;
  readonly badge?: string | number;
  readonly badgeLabel?: string;
  readonly status?: AppRailStatus;
  readonly statusLabel?: string;
  readonly caption?: string;
}

export interface AppRailAction {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
}

export type AppRailVisual = 'avatar' | 'icon' | 'mark';

const PRODUCT_SLUGS: ReadonlySet<string> = new Set<ProductSlug>([
  'ferrflow',
  'ferrvault',
  'ferrtrack',
  'ferrgrowth',
  'ferragents',
  'ferrfleet',
  'ferrlens',
  'ferrmail',
  'teams',
  'admin',
  'ferrlabs',
]);

export function railVisual(item: AppRailItem): AppRailVisual {
  if (item.avatar) return 'avatar';
  return item.icon ? 'icon' : 'mark';
}

export function railGlyph(item: AppRailItem): ProductSlug {
  if (item.product) return item.product;
  return PRODUCT_SLUGS.has(item.id) ? (item.id as ProductSlug) : 'ferrlabs';
}

export function railAccent(item: AppRailItem): string {
  return item.avatar?.color ?? item.accent;
}

export function railBadge(item: AppRailItem): string | null {
  return item.badge === undefined || item.badge === '' ? null : String(item.badge);
}

export function railTipCaption(item: AppRailItem): string | null {
  const parts = [item.caption, item.statusLabel].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

export function railItemLabel(item: AppRailItem): string {
  const parts = [item.label];
  if (item.caption) parts.push(item.caption);
  if (item.statusLabel) parts.push(item.statusLabel);
  const badge = item.badgeLabel ?? railBadge(item);
  if (badge) parts.push(badge);
  if (item.locked) parts.push('no active subscription');
  if (item.newTab) parts.push('opens in a new tab');
  return parts.join(', ');
}

export function sizedIcon(markup: string, size: number): string {
  // nosemgrep: html-in-template-string
  return markup.replace('<svg ', `<svg width="${size}" height="${size}" `);
}
