import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkArchitecture } from './check.js';
import { ArchitectureError } from './error.js';
import type { Layer } from './layers.js';

export type Files = Readonly<Record<string, string>>;

const created: string[] = [];

const TSCONFIG = JSON.stringify({
  compilerOptions: {
    target: 'ES2022',
    module: 'ES2022',
    moduleResolution: 'bundler',
    experimentalDecorators: true,
    paths: { '@app/*': ['./src/app/*'] },
  },
  include: ['src/**/*.ts'],
});

export function write(root: string, files: Files): void {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
}

export function createProject(files: Files): string {
  const root = mkdtempSync(join(tmpdir(), 'archtest-'));
  created.push(root);
  write(root, {
    'tsconfig.json': TSCONFIG,
    'package.json': '{}',
    'src/main.ts': "import './app/app';\n",
    'src/app/app.ts': 'export const app = 1;\n',
    ...files,
  });
  return root;
}

export function removeProjects(): void {
  for (const root of created.splice(0)) rmSync(root, { recursive: true, force: true });
}

export async function failure(root: string, layers: readonly Layer[] = []): Promise<string> {
  try {
    await checkArchitecture({ root, layers });
  } catch (error) {
    if (error instanceof ArchitectureError) return error.message;
    throw error;
  }
  return '';
}

export function component(name: string, metadata = "templateUrl: './x.html'"): string {
  return [
    "import { Component } from '@angular/core';",
    `@Component({ selector: 'x-x', ${metadata} })`,
    `export class ${name} {}`,
    '',
  ].join('\n');
}
