import type { Dependency } from './engine.js';

export function cyclicEdges(edges: readonly Dependency[]): readonly Dependency[] {
  const next = new Map<string, Set<string>>();
  for (const { source, target } of edges) {
    next.set(source, (next.get(source) ?? new Set<string>()).add(target));
  }
  const cache = new Map<string, ReadonlySet<string>>();
  const reachableFrom = (start: string): ReadonlySet<string> => {
    const cached = cache.get(start);
    if (cached) return cached;
    const seen = new Set([start]);
    for (const file of seen) for (const target of next.get(file) ?? []) seen.add(target);
    cache.set(start, seen);
    return seen;
  };
  return [...next].flatMap(([source, targets]) =>
    [...targets]
      .filter((target) => reachableFrom(target).has(source))
      .map((target) => ({ source, target })),
  );
}
