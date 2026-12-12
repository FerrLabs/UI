export interface ProjectSwitcherReorderLabels {
  readonly grip: string;
  readonly gripTooltip: string;
  readonly gripDescription: string;
  readonly hint: string;
  readonly cancel: string;
  readonly pickedUp: string;
  readonly moved: string;
  readonly dropped: string;
  readonly cancelled: string;
}

export const DEFAULT_REORDER_LABELS: ProjectSwitcherReorderLabels = {
  grip: 'Reorder {label}',
  gripTooltip: 'Drag to reorder',
  gripDescription: 'Press Space to pick up, arrow keys to move, Space to drop, Escape to cancel.',
  hint: 'Choose where {label} goes',
  cancel: 'Cancel',
  pickedUp: '{label} picked up, position {position} of {total}.',
  moved: '{label}, position {position} of {total}.',
  dropped: '{label} dropped at position {position} of {total}.',
  cancelled: 'Move cancelled. {label} is back at position {position}.',
};

export interface ReorderLabelValues {
  readonly label: string;
  readonly position?: number;
  readonly total?: number;
}

export function fillReorderLabel(template: string, values: ReorderLabelValues): string {
  return template.replace(
    /\{(label|position|total)\}/g,
    (placeholder, key: keyof ReorderLabelValues) => String(values[key] ?? placeholder),
  );
}
