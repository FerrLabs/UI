import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));
const routedPeers = ['@angular/router', '@angular/localize', '@analogjs/router'];
const otherEntries = ['src', 'docs', 'markdown'];

function sources(directory: string): string[] {
  return readdirSync(join(root, directory), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .map((file) => join(root, directory, file));
}

describe('peers of the site-locale entry', () => {
  it('are imported by no other entry', () => {
    const offenders = otherEntries
      .flatMap(sources)
      .filter((file) =>
        routedPeers.some((peer) => readFileSync(file, 'utf8').includes(`from '${peer}`)),
      );
    expect(offenders).toEqual([]);
  });

  it('are optional', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
      peerDependencies: Record<string, string>;
      peerDependenciesMeta: Record<string, { optional?: boolean }>;
    };
    for (const peer of routedPeers) {
      expect(manifest.peerDependencies[peer], peer).toBeDefined();
      expect(manifest.peerDependenciesMeta[peer]?.optional, peer).toBe(true);
    }
  });
});
