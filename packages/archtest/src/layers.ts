import { statSync } from 'node:fs';
import { join } from 'node:path';
import { ArchitectureError } from './error.js';

const LAYERS = ['core', 'shared', 'layout', 'pages'] as const;

export type Layer = (typeof LAYERS)[number];

export function verifyLayers(root: string, declared: readonly Layer[]): void {
  const problems = LAYERS.flatMap((layer) => {
    const folder = join(root, 'src', 'app', layer);
    const exists = statSync(folder, { throwIfNoEntry: false })?.isDirectory() ?? false;
    if (exists === declared.includes(layer)) return [];
    return exists
      ? [`src/app/${layer} exists but "${layer}" is not declared in layers`]
      : [`"${layer}" is declared in layers but src/app/${layer} does not exist`];
  });
  if (problems.length > 0) throw new ArchitectureError(problems.join('\n'));
}
