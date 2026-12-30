import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';
import { detectors, type Detector } from './detectors.js';
import type { Project } from './engine.js';
import type { Violation } from './rules.js';
import { descendants } from './syntax.js';

function counted(findings: readonly string[]): readonly string[] {
  const counts = new Map<string, number>();
  for (const finding of findings) counts.set(finding, (counts.get(finding) ?? 0) + 1);
  return [...counts].map(([finding, count]) => (count > 1 ? `${finding} x${count}` : finding));
}

async function fileViolations(
  root: string,
  file: string,
  rules: readonly Detector[],
): Promise<readonly Violation[]> {
  const text = await readFile(join(root, file), 'utf8');
  const nodes = descendants(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return rules.flatMap(({ rule, appliesTo, find }) =>
    appliesTo(file)
      ? counted(find(nodes)).map((finding) => {
          const key = `${file}: ${finding}`;
          return { rule, key, detail: key };
        })
      : [],
  );
}

export async function contentViolations(
  project: Project,
  sharedComponents: ReadonlySet<string>,
): Promise<readonly Violation[]> {
  const rules = detectors(sharedComponents);
  const sources = project.files.filter((file) => !file.endsWith('.d.ts'));
  const found = await Promise.all(sources.map((file) => fileViolations(project.root, file, rules)));
  return found.flat();
}
