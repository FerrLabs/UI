const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function tabbablesIn(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(TABBABLE));
}

/**
 * A panel rendered in a CDK overlay sits at the end of the body, so the browser's tab order no
 * longer runs from the trigger into the panel and back out. These two helpers restore it.
 */

/** Tab on the trigger while the panel is open moves into the panel. */
export function enterPanelOnTab(event: KeyboardEvent, panel: HTMLElement | undefined): void {
  if (event.key !== 'Tab' || event.shiftKey || !panel) return;
  const first = tabbablesIn(panel)[0];
  if (!first) return;
  event.preventDefault();
  first.focus();
}

/**
 * Tab past the last control of the panel hands focus back to the trigger, so the browser carries
 * on from there; the caller closes the panel. Shift+Tab before the first control stops on the
 * trigger and keeps the panel open. Returns true when the panel should close.
 */
export function leavePanelOnTab(
  event: KeyboardEvent,
  panel: HTMLElement,
  trigger: HTMLElement,
): boolean {
  if (event.key !== 'Tab') return false;
  const controls = tabbablesIn(panel);
  const active = panel.ownerDocument.activeElement;
  if (event.shiftKey) {
    if (active !== controls[0]) return false;
    event.preventDefault();
    trigger.focus();
    return false;
  }
  if (active !== controls[controls.length - 1]) return false;
  trigger.focus();
  return true;
}
