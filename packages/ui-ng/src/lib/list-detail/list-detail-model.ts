export type ListDetailPhase = 'closed' | 'open' | 'leaving';

export interface ListDetailState {
  readonly phase: ListDetailPhase;
  readonly narrow: boolean;
  readonly expanded: boolean;
  readonly hasPlaceholder: boolean;
}

export interface ListDetailLayout {
  readonly single: boolean;
  readonly listHidden: boolean;
  readonly asideShown: boolean;
}

export type EscapeAction = 'restore' | 'close' | null;

export const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
export const CURRENT_ROW = '[aria-current]:not([aria-current="false"]), [aria-selected="true"]';
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

export function nextPhase(open: boolean, previous: ListDetailPhase | undefined): ListDetailPhase {
  if (open) return 'open';
  return previous === 'open' || previous === 'leaving' ? 'leaving' : 'closed';
}

export function listDetailLayout(state: ListDetailState): ListDetailLayout {
  const present = state.phase !== 'closed';
  const single = state.narrow || (state.expanded && present);
  return {
    single,
    listHidden: single && present,
    asideShown: present || (state.hasPlaceholder && !state.narrow),
  };
}

export function escapeAction(open: boolean, expanded: boolean, narrow: boolean): EscapeAction {
  if (!open) return null;
  return expanded && !narrow ? 'restore' : 'close';
}

export function ownsEscape(target: EventTarget | null, host: Element): boolean {
  if (!(target instanceof Element)) return true;
  if (target === target.ownerDocument.body) return true;
  return host.contains(target) && !target.matches(EDITABLE);
}

export function focusTarget(row: Element | null): HTMLElement | null {
  if (!row) return null;
  const target = row.matches(FOCUSABLE) ? row : row.querySelector(FOCUSABLE);
  return target instanceof HTMLElement ? target : null;
}
