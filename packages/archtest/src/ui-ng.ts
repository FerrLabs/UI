import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import ts from 'typescript';
import { z } from 'zod';
import { ArchitectureError } from './error.js';
import { readJson } from './json.js';

const PACKAGE = '@ferrlabs/ui-ng';

const dependencyMap = z.record(z.string(), z.string()).optional();
const manifestSchema = z.object({
  dependencies: dependencyMap,
  devDependencies: dependencyMap,
  peerDependencies: dependencyMap,
});

function resolveBundle(manifest: string): string {
  try {
    return createRequire(manifest).resolve(PACKAGE);
  } catch (error) {
    throw new ArchitectureError(`${PACKAGE} is declared but cannot be resolved: run the install`, {
      cause: error,
    });
  }
}

function exportedComponents(bundle: string, code: string): readonly string[] {
  return ts
    .createSourceFile(bundle, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS)
    .statements.filter(ts.isExportDeclaration)
    .flatMap(({ exportClause }) =>
      exportClause && ts.isNamedExports(exportClause) ? [...exportClause.elements] : [],
    )
    .map((element) => element.name.text)
    .filter((name) => name.endsWith('Component'));
}

export async function sharedComponents(root: string): Promise<ReadonlySet<string>> {
  const manifest = join(root, 'package.json');
  const declared = await readJson(manifest, manifestSchema);
  if (!declared) throw new ArchitectureError(`${manifest} does not exist`);
  const { dependencies, devDependencies, peerDependencies } = declared;
  if (!{ ...peerDependencies, ...devDependencies, ...dependencies }[PACKAGE]) return new Set();
  const bundle = resolveBundle(manifest);
  const names = exportedComponents(bundle, await readFile(bundle, 'utf8'));
  if (names.length === 0) {
    throw new ArchitectureError(`No *Component export found in ${bundle}`);
  }
  return new Set(names);
}
