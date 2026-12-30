import { compareText } from './compare-text.js';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { ArchitectureError } from './error.js';
import { readJson } from './json.js';
import { isRuleName, type RuleName, type Violation } from './rules.js';

const FILE = 'architecture-baseline.json';

const schema = z.record(z.string(), z.array(z.string()));

export interface BaselineEntry {
  readonly rule: RuleName;
  readonly key: string;
}

export interface Comparison {
  readonly fresh: readonly Violation[];
  readonly stale: readonly BaselineEntry[];
}

async function readBaseline(root: string): Promise<readonly BaselineEntry[]> {
  const content = (await readJson(join(root, FILE), schema)) ?? {};
  return Object.entries(content).flatMap(([rule, keys]) => {
    if (!isRuleName(rule)) throw new ArchitectureError(`Unknown rule "${rule}" in ${FILE}`);
    return keys.map((key) => ({ rule, key }));
  });
}

export async function compareWithBaseline(
  root: string,
  violations: readonly Violation[],
): Promise<Comparison> {
  const listed = await readBaseline(root);
  const identity = ({ rule, key }: BaselineEntry): string => `${rule}\n${key}`;
  const known = new Set(listed.map(identity));
  const current = new Set(violations.map(identity));
  return {
    fresh: violations.filter((violation) => !known.has(identity(violation))),
    stale: listed.filter((entry) => !current.has(identity(entry))),
  };
}

export async function writeBaseline(root: string, violations: readonly Violation[]): Promise<void> {
  const rules = [...new Set(violations.map(({ rule }) => rule))].sort(compareText);
  const content = Object.fromEntries(
    rules.map((rule) => {
      const keys = violations.filter((item) => item.rule === rule).map(({ key }) => key);
      return [rule, [...new Set(keys)].sort(compareText)];
    }),
  );
  await writeFile(join(root, FILE), `${JSON.stringify(content, null, 2)}\n`);
}
