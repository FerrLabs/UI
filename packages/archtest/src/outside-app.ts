import { dependencies, type Dependency, type Project } from './engine.js';

const OUTSIDE_APP = 'src/(?!app/)';

export interface IndirectDependency extends Dependency {
  readonly via: string;
}

export async function reachedOutsideApp(
  project: Project,
  from: string,
): Promise<readonly IndirectDependency[]> {
  if (!project.files.some((file) => new RegExp(`^${OUTSIDE_APP}`).test(file))) return [];
  const [entries, onward] = await Promise.all([
    dependencies(project, from, OUTSIDE_APP),
    dependencies(project, OUTSIDE_APP, 'src/'),
  ]);
  return entries.flatMap(({ source, target: via }) => {
    const seen = new Set([via]);
    for (const file of seen) {
      for (const edge of onward) if (edge.source === file) seen.add(edge.target);
    }
    return [...seen]
      .filter((target) => target.startsWith('src/app/'))
      .map((target) => ({ source, target, via }));
  });
}
