import { compareText } from './compare-text.js';
import { join } from 'node:path';
import { EmptyTestViolation, ImportKind } from 'archunit/dist/src/common/index.js';
import { clearGraphCache, extractGraph } from 'archunit/dist/src/common/extraction/index.js';
import { projectFiles, ViolatingFileDependency } from 'archunit/dist/src/files/index.js';
import { cyclicEdges } from './cycles.js';
import { ArchitectureError } from './error.js';
import { positionKey, typeOnlySpecifierImports } from './type-imports.js';

const OPTIONS = { extendedDependencies: true } as const;

export interface Project {
  readonly root: string;
  readonly files: readonly string[];
}

export interface Dependency {
  readonly source: string;
  readonly target: string;
}

function isProductionSource(file: string): boolean {
  return file.startsWith('src/') && !/\.(spec|test)\.ts$/.test(file);
}

function productionUnder(folder: string): RegExp {
  // nosemgrep: detect-non-literal-regexp
  return new RegExp(String.raw`^${folder}(?!.*\.(spec|test)\.ts$)`);
}

async function fromEngine<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ArchitectureError(`Could not analyse the project: ${reason}`, { cause: error });
  }
}

function graphOf(root: string) {
  return fromEngine(() => extractGraph(join(root, 'tsconfig.json'), OPTIONS));
}

export async function loadProject(root: string): Promise<Project> {
  clearGraphCache();
  const graph = await graphOf(root);
  const files = [...new Set(graph.map((edge) => edge.source))]
    .filter(isProductionSource)
    .sort(compareText);
  if (files.length === 0) {
    throw new ArchitectureError(`No source file found under ${join(root, 'src')} by tsconfig.json`);
  }
  return { root, files };
}

export async function dependencies(
  project: Project,
  sourceFolder: string,
  targetFolder: string,
): Promise<readonly Dependency[]> {
  const violations = await fromEngine(() =>
    projectFiles(join(project.root, 'tsconfig.json'))
      .inPath(productionUnder(sourceFolder))
      .shouldNot()
      .dependOnFiles()
      // nosemgrep: detect-non-literal-regexp
      .inPath(new RegExp(`^${targetFolder}`))
      .check(OPTIONS),
  );
  return violations.map((violation) => {
    if (violation instanceof ViolatingFileDependency) {
      const { sourceLabel, targetLabel } = violation.dependency;
      return { source: sourceLabel, target: targetLabel };
    }
    throw new ArchitectureError(
      violation instanceof EmptyTestViolation
        ? violation.message
        : 'Unsupported violation reported by the engine',
    );
  });
}

export async function runtimeCycleEdges(project: Project): Promise<readonly Dependency[]> {
  const graph = await graphOf(project.root);
  const candidates = graph.filter(
    ({ source, target, external, importKinds }) =>
      !external &&
      source !== target &&
      isProductionSource(source) &&
      isProductionSource(target) &&
      !importKinds.includes(ImportKind.TYPE) &&
      !importKinds.includes(ImportKind.DYNAMIC),
  );
  const typeOnly = await typeOnlySpecifierImports(
    project.root,
    new Set(candidates.map(({ source }) => source)),
  );
  return cyclicEdges(candidates.filter((edge) => !typeOnly.has(positionKey(edge))));
}
