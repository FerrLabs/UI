export const FIXES = {
  'core-is-foundation': 'move the shared code into core or i18n, or invert the dependency',
  'shared-below-features': 'move the dependency into shared or core, or move the importer up',
  'pages-are-leaves': 'move what is reused out of pages into shared or core',
  'pages-not-on-layout': 'move what both need into shared or core',
  'no-runtime-cycles': 'extract the common code into a third file, or use `import type`',
  'http-through-core': 'move the request into a service in core',
  'ui-ng-first': 'use the @ferrlabs/ui-ng component, or extend it upstream',
  'separate-component-files': 'use templateUrl and styleUrl',
  'telemetry-through-package': 'go through @ferrlabs/telemetry',
  'no-native-dialogs': 'use the ui-ng modal',
} as const;

export type RuleName = keyof typeof FIXES;

export function isRuleName(name: string): name is RuleName {
  return Object.hasOwn(FIXES, name);
}

export interface Violation {
  readonly rule: RuleName;
  readonly key: string;
  readonly detail: string;
}
