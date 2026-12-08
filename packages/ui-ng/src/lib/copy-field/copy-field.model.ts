export interface CopyFieldLabels {
  readonly copy: string;
  readonly copied: string;
  readonly copyFailed: string;
}

export const DEFAULT_COPY_FIELD_LABELS: CopyFieldLabels = {
  copy: 'Copy',
  copied: 'Copied to clipboard.',
  copyFailed: 'Could not copy. Select the value and copy it yourself.',
};

export function resolveCopyFieldLabels(overrides: Partial<CopyFieldLabels>): CopyFieldLabels {
  const provided = Object.fromEntries(
    Object.entries(overrides).filter(([, label]) => label !== undefined),
  );
  return { ...DEFAULT_COPY_FIELD_LABELS, ...provided };
}
