import { isDevMode } from '@angular/core';

const warned = new Set<string>();

export function warnDeprecated(key: string, message: string): void {
  if (!isDevMode() || warned.has(key)) return;
  warned.add(key);
  console.warn(`[@ferrlabs/ui-ng] ${message}`);
}

export function deprecatedInput<T>(key: string, message: string): (value: T) => T {
  return (value) => {
    if (value) warnDeprecated(key, message);
    return value;
  };
}
