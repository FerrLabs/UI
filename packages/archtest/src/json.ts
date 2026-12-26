import { readFile } from 'node:fs/promises';
import type { z } from 'zod';
import { ArchitectureError } from './error.js';

function isMissing(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

export async function readJson<T extends z.ZodType>(
  path: string,
  schema: T,
): Promise<z.infer<T> | undefined> {
  try {
    return schema.parse(JSON.parse(await readFile(path, 'utf8')));
  } catch (error) {
    if (isMissing(error)) return undefined;
    const reason = error instanceof Error ? error.message : String(error);
    throw new ArchitectureError(`Cannot read ${path}: ${reason}`, { cause: error });
  }
}
