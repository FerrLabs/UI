import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { compareWithBaseline, writeBaseline } from './baseline.js';
import { contentViolations } from './content-rules.js';
import { loadProject } from './engine.js';
import { ArchitectureError } from './error.js';
import { importViolations } from './import-rules.js';
import { verifyLayers, type Layer } from './layers.js';
import { report } from './report.js';
import { sharedComponents } from './ui-ng.js';

export interface ArchitectureOptions {
  readonly layers: readonly Layer[];
  readonly root?: string;
}

function updateRequested(): boolean {
  if (process.env['ARCHTEST_UPDATE_BASELINE'] !== '1') return false;
  if (process.env['CI']) {
    throw new ArchitectureError('ARCHTEST_UPDATE_BASELINE is refused when CI is set');
  }
  return true;
}

export async function checkArchitecture({ layers, root }: ArchitectureOptions): Promise<void> {
  const update = updateRequested();
  const directory = realpathSync(resolve(root ?? process.cwd()));
  verifyLayers(directory, layers);
  const project = await loadProject(directory);
  const [imports, contents] = await Promise.all([
    importViolations(project, layers),
    sharedComponents(directory).then((shared) => contentViolations(project, shared)),
  ]);
  const violations = [...imports, ...contents];
  if (update) return writeBaseline(directory, violations);
  const comparison = await compareWithBaseline(directory, violations);
  if (comparison.fresh.length > 0 || comparison.stale.length > 0) {
    throw new ArchitectureError(report(comparison));
  }
}
