export function compareText(a: string, b: string): number {
  return a.localeCompare(b, 'en');
}
