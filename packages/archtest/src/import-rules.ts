import { dependencies, runtimeCycleEdges, type Dependency, type Project } from './engine.js';
import type { Layer } from './layers.js';
import { reachedOutsideApp } from './outside-app.js';
import type { RuleName, Violation } from './rules.js';

interface BoundaryRule {
  readonly rule: RuleName;
  readonly layers: readonly Layer[];
  readonly from: string;
  readonly to: string;
  readonly allows: (source: string, target: string) => boolean;
  readonly followsOutsideApp?: true;
}

const BOUNDARIES: readonly BoundaryRule[] = [
  {
    rule: 'core-is-foundation',
    layers: ['core'],
    from: 'src/app/core/',
    to: 'src/app/',
    allows: (_source, target) => /^src\/app\/(core|i18n)\//.test(target),
    followsOutsideApp: true,
  },
  {
    rule: 'shared-below-features',
    layers: ['shared'],
    from: 'src/app/shared/',
    to: 'src/app/',
    allows: (_source, target) => /^src\/app\/(shared|core|i18n)\//.test(target),
    followsOutsideApp: true,
  },
  {
    rule: 'pages-are-leaves',
    layers: ['pages'],
    from: 'src/',
    to: 'src/app/pages/',
    allows: (source) => /^src\/(app\/pages\/.+|(app\/)?[^/]+)$/.test(source),
  },
  {
    rule: 'pages-not-on-layout',
    layers: ['pages', 'layout'],
    from: 'src/app/pages/',
    to: 'src/app/layout/',
    allows: () => false,
  },
];

function toViolation(rule: RuleName, { source, target }: Dependency, via = ''): Violation {
  const key = `${source} -> ${target}`;
  return { rule, key, detail: `${key}${via}` };
}

async function boundaryViolations(
  project: Project,
  { rule, from, to, allows, followsOutsideApp }: BoundaryRule,
): Promise<readonly Violation[]> {
  const direct = await dependencies(project, from, to);
  const indirect = followsOutsideApp ? await reachedOutsideApp(project, from) : [];
  return [
    ...direct
      .filter(({ source, target }) => !allows(source, target))
      .map((dependency) => toViolation(rule, dependency)),
    ...indirect
      .filter(({ source, target }) => !allows(source, target))
      .map((dependency) => toViolation(rule, dependency, ` (through ${dependency.via})`)),
  ];
}

async function cycleViolations(project: Project): Promise<readonly Violation[]> {
  const edges = await runtimeCycleEdges(project);
  return edges.map((edge) => toViolation('no-runtime-cycles', edge));
}

export async function importViolations(
  project: Project,
  layers: readonly Layer[],
): Promise<readonly Violation[]> {
  const applicable = BOUNDARIES.filter((boundary) =>
    boundary.layers.every((layer) => layers.includes(layer)),
  );
  const found = await Promise.all([
    ...applicable.map((boundary) => boundaryViolations(project, boundary)),
    cycleViolations(project),
  ]);
  return found.flat();
}
