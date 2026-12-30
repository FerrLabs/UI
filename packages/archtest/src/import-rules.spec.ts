import { afterEach, describe, expect, it } from 'vitest';
import type { Layer } from './layers.js';
import { createProject, failure, removeProjects, type Files } from './project.fixture.js';

afterEach(removeProjects);

interface Case {
  readonly rule: string;
  readonly layers: readonly Layer[];
  readonly files: Files;
  readonly violating: Files;
  readonly expected: string;
}

const CASES: readonly Case[] = [
  {
    rule: 'core-is-foundation',
    layers: ['core', 'shared'],
    files: {
      'src/app/core/a.ts': "import { t } from '../i18n/t';\nexport const a = t;\n",
      'src/app/i18n/t.ts': 'export const t = 1;\n',
      'src/app/shared/s.ts': 'export const s = 1;\n',
    },
    violating: { 'src/app/core/b.ts': "export { s } from '../shared/s';\n" },
    expected: 'src/app/core/b.ts -> src/app/shared/s.ts',
  },
  {
    rule: 'shared-below-features',
    layers: ['core', 'shared', 'layout'],
    files: {
      'src/app/core/a.ts': 'export const a = 1;\n',
      'src/app/layout/l.ts': 'export const l = 1;\n',
      'src/app/shared/s.ts': "import { a } from '@app/core/a';\nexport const s = a;\n",
    },
    violating: {
      'src/app/shared/bad.ts': "import { l } from '@app/layout/l';\nexport const b = l;\n",
    },
    expected: 'src/app/shared/bad.ts -> src/app/layout/l.ts',
  },
  {
    rule: 'pages-are-leaves',
    layers: ['core', 'pages'],
    files: {
      'src/app/app.routes.ts': "export const r = () => import('./pages/p');\n",
      'src/app/pages/p.ts': 'export const p = 1;\n',
      'src/app/pages/q.ts': "import { p } from './p';\nexport const q = p;\n",
      'src/app/core/a.ts': 'export const a = 1;\n',
    },
    violating: { 'src/app/core/lazy.ts': "export const l = () => import('../pages/p');\n" },
    expected: 'src/app/core/lazy.ts -> src/app/pages/p.ts',
  },
  {
    rule: 'pages-not-on-layout',
    layers: ['layout', 'pages'],
    files: {
      'src/app/layout/l.ts': 'export interface L { id: string }\n',
      'src/app/pages/p.ts': 'export const p = 1;\n',
    },
    violating: {
      'src/app/pages/q.ts': "import type { L } from '../layout/l';\nexport type Q = L;\n",
    },
    expected: 'src/app/pages/q.ts -> src/app/layout/l.ts',
  },
];

describe.each(CASES)('$rule', ({ rule, layers, files, violating, expected }) => {
  it('accepts a clean project', async () => {
    await expect(failure(createProject(files), layers)).resolves.toBe('');
  });

  it('reports the forbidden import', async () => {
    const message = await failure(createProject({ ...files, ...violating }), layers);
    expect(message).toContain(`${rule} (fix: `);
    expect(message).toContain(expected);
  });

  it('ignores spec files', async () => {
    const specs = Object.fromEntries(
      Object.entries(violating).map(([path, code]) => [path.replace(/\.ts$/, '.spec.ts'), code]),
    );
    await expect(failure(createProject({ ...files, ...specs }), layers)).resolves.toBe('');
  });
});

describe.each([
  ['core', 'core-is-foundation'],
  ['shared', 'shared-below-features'],
] as const)('%s through a barrel outside src/app', (layer, rule) => {
  const files = {
    'src/app/pages/p.ts': 'export const p = 1;\n',
    'src/barrel.ts': "export * from './deeper';\n",
    'src/deeper.ts': "export { p } from './app/pages/p';\n",
    'src/version.ts': 'export const v = 1;\n',
  };

  it('cannot reach pages', async () => {
    const root = createProject({
      ...files,
      [`src/app/${layer}/a.ts`]: "export { p } from '../../barrel';\n",
    });
    const message = await failure(root, [layer, 'pages']);
    expect(message).toContain(`${rule} (fix: `);
    expect(message).toContain(
      `src/app/${layer}/a.ts -> src/app/pages/p.ts (through src/barrel.ts)`,
    );
  });

  it('may import a harmless file there', async () => {
    const root = createProject({
      ...files,
      [`src/app/${layer}/a.ts`]: "export { v } from '../../version';\n",
    });
    await expect(failure(root, [layer, 'pages'])).resolves.toBe('');
  });
});

describe('no-runtime-cycles', () => {
  const a = "import { b } from './b';\nexport const a = () => b;\n";
  const back = (name: string) => `import { a } from './a';\nexport const ${name} = () => a;\n`;

  it('lists every edge of a cycle, including through a re-export', async () => {
    const root = createProject({
      'src/app/a.ts': a,
      'src/app/b.ts': "export { c as b } from './c';\n",
      'src/app/c.ts': "import { a } from '@app/a';\nexport const c = () => a;\n",
    });
    const message = await failure(root);
    expect(message).toContain('no-runtime-cycles');
    for (const edge of ['a.ts -> src/app/b.ts', 'b.ts -> src/app/c.ts', 'c.ts -> src/app/a.ts']) {
      expect(message).toContain(`src/app/${edge}`);
    }
  });

  it('reports a second cycle added to a baselined one, whatever the import order', async () => {
    const listed = ['src/app/a.ts -> src/app/b.ts', 'src/app/b.ts -> src/app/a.ts'];
    const both =
      "import { d } from './d';\nimport { b } from './b';\nexport const a = () => [b, d];\n";
    const root = createProject({
      'src/app/a.ts': both,
      'src/app/b.ts': back('b'),
      'src/app/d.ts': back('d'),
      'architecture-baseline.json': JSON.stringify({ 'no-runtime-cycles': listed }),
    });
    const message = await failure(root);
    expect(message).toContain('src/app/a.ts -> src/app/d.ts');
    expect(message).toContain('src/app/d.ts -> src/app/a.ts');
    expect(message).not.toContain('stale');
    expect(message).not.toContain('src/app/b.ts');
  });

  it('ignores an edge leaving a cycle', async () => {
    const root = createProject({
      'src/app/a.ts':
        "import { b } from './b';\nimport { l } from './leaf';\nexport const a = () => [b, l];\n",
      'src/app/b.ts': back('b'),
      'src/app/leaf.ts': 'export const l = 1;\n',
    });
    await expect(failure(root)).resolves.not.toContain('leaf');
  });

  it.each([
    ['type-only', "import type { a } from './a';\nexport const b: typeof a | 0 = 0;\n"],
    ['inline type', "import { type a } from './a';\nexport const b: typeof a | 0 = 0;\n"],
    ['inline type re-export', "export { type a } from './a';\nexport const b = 0;\n"],
    ['lazy', "export const b = () => import('./a');\n"],
  ])('ignores a %s cycle', async (_kind, b) => {
    await expect(failure(createProject({ 'src/app/a.ts': a, 'src/app/b.ts': b }))).resolves.toBe(
      '',
    );
  });

  it('keeps an import mixing types and values', async () => {
    const b = "import { type x, a } from './a';\nexport const b = () => a;\n";
    const root = createProject({ 'src/app/a.ts': a, 'src/app/b.ts': b });
    await expect(failure(root)).resolves.toContain('src/app/b.ts -> src/app/a.ts');
  });
});
