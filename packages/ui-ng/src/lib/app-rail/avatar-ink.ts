const DARK_INK = '#101012';
const LIGHT_INK = '#ffffff';
const DARK_INK_LUMINANCE = 0.0052;

function hexChannels(color: string): readonly number[] | null {
  const hex = color.trim().replace('#', '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
}

function relativeLuminance(channels: readonly number[]): number {
  const [r, g, b] = channels.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function avatarInk(background: string): string {
  const channels = hexChannels(background);
  if (!channels) return DARK_INK;
  const luminance = relativeLuminance(channels);
  const onDark = (luminance + 0.05) / (DARK_INK_LUMINANCE + 0.05);
  const onLight = 1.05 / (luminance + 0.05);
  return onDark >= onLight ? DARK_INK : LIGHT_INK;
}
