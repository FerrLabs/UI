import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkArchitecture } from './check.js';
import { ArchitectureError } from './index.js';
import { createProject, failure, removeProjects, write, type Files } from './project.fixture.js';

beforeEach(() => {
  vi.stubEnv('CI', '');
});

afterEach(() => {
  removeProjects();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const DIALOG = 'export const x = () => window.alert(1);\n';
const BASELINE = 'architecture-baseline.json';

function baseline(content: Readonly<Record<string, readonly string[]>>): Files {
  return { [BASELINE]: JSON.stringify(content) };
}

describe('layers', () => {
  const files = { 'src/app/features/x.ts': 'export const x = 1;\n' };

  it('rejects a renamed layer', async () => {
    await expect(failure(createProject(files), ['pages'])).resolves.toContain(
      'src/app/pages does not exist',
    );
  });

  it('rejects an undeclared layer', async () => {
    const root = createProject({ 'src/app/shared/x.ts': 'export const x = 1;\n' });
    await expect(failure(root)).resolves.toContain('"shared" is not declared');
  });

  it('rejects an empty project', async () => {
    const root = createProject({});
    write(root, { 'tsconfig.json': JSON.stringify({ include: ['other/**/*.ts'] }) });
    write(root, { 'other/x.ts': 'export const x = 1;\n' });
    await expect(failure(root)).resolves.toContain('No source file found');
  });

  it('rejects a layer holding only specs', async () => {
    const root = createProject({ 'src/app/core/x.spec.ts': 'export const x = 1;\n' });
    await expect(failure(root, ['core'])).resolves.toContain('checks nothing');
  });
});

describe('root', () => {
  it('gives the same result from another working directory', async () => {
    const root = createProject({ 'src/app/x.ts': DIALOG });
    const explicit = await failure(root);
    vi.spyOn(process, 'cwd').mockReturnValue(join(root, 'src'));
    await expect(failure(root)).resolves.toBe(explicit);
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    await expect(checkArchitecture({ layers: [] })).rejects.toThrow(explicit);
  });

  it('throws ArchitectureError without a tsconfig', async () => {
    await expect(checkArchitecture({ layers: [], root: '/' })).rejects.toThrow(ArchitectureError);
  });
});

describe('baseline', () => {
  it('accepts listed violations', async () => {
    const root = createProject({
      'src/app/x.ts': DIALOG,
      ...baseline({ 'no-native-dialogs': ['src/app/x.ts: window.alert'] }),
    });
    await expect(failure(root)).resolves.toBe('');
  });

  it('fails on a new violation only', async () => {
    const root = createProject({
      'src/app/x.ts': DIALOG,
      'src/app/y.ts': DIALOG,
      ...baseline({ 'no-native-dialogs': ['src/app/x.ts: window.alert'] }),
    });
    const message = await failure(root);
    expect(message).toContain('src/app/y.ts');
    expect(message).not.toContain('src/app/x.ts');
  });

  it('fails on a stale entry', async () => {
    const root = createProject(baseline({ 'no-native-dialogs': ['src/app/x.ts: window.alert'] }));
    await expect(failure(root)).resolves.toContain('stale baseline entries');
  });

  it('fails on an unknown rule', async () => {
    const root = createProject(baseline({ nope: [] }));
    await expect(failure(root)).resolves.toContain('Unknown rule "nope"');
  });

  it('fails on a malformed file', async () => {
    const root = createProject({ [BASELINE]: '[' });
    await expect(failure(root)).resolves.toContain('Cannot read');
  });

  it('rewrites a sorted baseline on demand, cycles included', async () => {
    vi.stubEnv('ARCHTEST_UPDATE_BASELINE', '1');
    const root = createProject({
      'src/app/z.ts': DIALOG,
      'src/app/b.ts': "import { c } from './c';\nexport const b = () => c;\n",
      'src/app/c.ts': "import { b } from './b';\nexport const c = () => b;\n",
      'src/app/a.ts': DIALOG,
    });
    await checkArchitecture({ layers: [], root });
    const written: unknown = JSON.parse(readFileSync(join(root, BASELINE), 'utf8'));
    expect(written).toEqual({
      'no-native-dialogs': ['src/app/a.ts: window.alert', 'src/app/z.ts: window.alert'],
      'no-runtime-cycles': ['src/app/b.ts -> src/app/c.ts', 'src/app/c.ts -> src/app/b.ts'],
    });
    expect(Object.keys(written ?? {})).toEqual(['no-native-dialogs', 'no-runtime-cycles']);
    vi.stubEnv('ARCHTEST_UPDATE_BASELINE', '');
    await expect(failure(root)).resolves.toBe('');
  });

  it('refuses to rewrite on CI', async () => {
    vi.stubEnv('ARCHTEST_UPDATE_BASELINE', '1');
    vi.stubEnv('CI', 'true');
    const root = createProject({ 'src/app/x.ts': DIALOG });
    await expect(failure(root)).resolves.toContain('refused when CI is set');
    expect(() => readFileSync(join(root, BASELINE))).toThrow('ENOENT');
  });
});
