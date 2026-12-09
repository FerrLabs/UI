export function isClipped(control: HTMLInputElement): boolean {
  return control.scrollLeft + control.clientWidth < control.scrollWidth - 1;
}
