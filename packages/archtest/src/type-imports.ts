import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';
import { bindsOnlyTypes, descendants } from './syntax.js';

export interface Position {
  readonly source: string;
  readonly line?: number | undefined;
  readonly column?: number | undefined;
}

export function positionKey({ source, line, column }: Position): string {
  return `${source}:${line}:${column}`;
}

async function inFile(root: string, source: string): Promise<readonly string[]> {
  const text = await readFile(join(root, source), 'utf8');
  const file = ts.createSourceFile(source, text, ts.ScriptTarget.Latest, true);
  return descendants(file)
    .filter(bindsOnlyTypes)
    .map((node) => {
      const { line, character } = file.getLineAndCharacterOfPosition(node.getStart(file));
      return positionKey({ source, line: line + 1, column: character + 1 });
    });
}

export async function typeOnlySpecifierImports(
  root: string,
  sources: ReadonlySet<string>,
): Promise<ReadonlySet<string>> {
  const found = await Promise.all([...sources].map((source) => inFile(root, source)));
  return new Set(found.flat());
}
