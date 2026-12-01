export interface SecretFieldLabels {
  readonly show: string;
  readonly hide: string;
  readonly copy: string;
  readonly masked: string;
  readonly loading: string;
  readonly hidden: string;
  readonly copied: string;
  readonly copyFailed: string;
  readonly shown: (seconds: number) => string;
  readonly hidesSoon?: (seconds: number) => string;
  readonly keptShown?: string;
}

export const DEFAULT_SECRET_FIELD_LABELS: Required<SecretFieldLabels> = {
  show: 'Show',
  hide: 'Hide',
  copy: 'Copy',
  masked: 'Hidden. Use Show to read it, or Copy to copy it without showing it.',
  loading: 'Loading…',
  hidden: 'Hidden.',
  copied: 'Copied to clipboard.',
  copyFailed: 'Could not copy. Show the value, then select it and copy it yourself.',
  shown: (seconds) => (seconds > 0 ? `Shown. Hides again in ${seconds} seconds.` : 'Shown.'),
  hidesSoon: (seconds) => `Hides in ${seconds} seconds.`,
  keptShown: 'Stays shown while this field has focus.',
};

export function resolveSecretFieldLabels(
  overrides: Partial<SecretFieldLabels>,
): Required<SecretFieldLabels> {
  const provided = Object.fromEntries(
    Object.entries(overrides).filter(([, label]) => label !== undefined),
  );
  return { ...DEFAULT_SECRET_FIELD_LABELS, ...provided };
}

export const MASK_DOTS = '•'.repeat(12);

export function remaskSeconds(seconds: number): number {
  return Number.isFinite(seconds) && seconds >= 1 ? Math.floor(seconds) : 0;
}

export function secondsUntil(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function actionName(action: string, subject: string): string {
  return `${action} ${subject}`;
}
