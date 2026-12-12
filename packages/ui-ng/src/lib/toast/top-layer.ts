export const TOAST_CONTAINER_SELECTOR = 'flr-toast-container';

export function raiseToTopLayer(element: HTMLElement): void {
  if (typeof element.showPopover !== 'function') return;
  if (element.matches(':popover-open')) {
    if (element.contains(element.ownerDocument.activeElement)) return;
    element.hidePopover();
  }
  element.showPopover();
}

export function leaveTopLayer(element: HTMLElement): void {
  if (typeof element.hidePopover !== 'function') return;
  if (element.matches(':popover-open')) element.hidePopover();
}

export function isInToast(node: Node): boolean {
  return (node as Partial<Element>).closest?.(TOAST_CONTAINER_SELECTOR) != null;
}
