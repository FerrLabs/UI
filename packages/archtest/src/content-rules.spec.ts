import { afterEach, describe, expect, it } from 'vitest';
import type { Layer } from './layers.js';
import {
  component,
  createProject,
  failure,
  removeProjects,
  type Files,
} from './project.fixture.js';

afterEach(removeProjects);

interface Case {
  readonly name: string;
  readonly rule: string;
  readonly code: string;
  readonly found: string;
}

const PAGE = 'src/app/pages/p.ts';
const layers: readonly Layer[] = ['core', 'pages'];
const base: Files = { 'src/app/core/a.ts': 'export const a = 1;\n' };

const UI_NG: Files = {
  'package.json': JSON.stringify({ dependencies: { '@ferrlabs/ui-ng': '1' } }),
  'node_modules/@ferrlabs/ui-ng/package.json': JSON.stringify({
    name: '@ferrlabs/ui-ng',
    exports: { '.': { default: './ui.mjs' } },
  }),
  'node_modules/@ferrlabs/ui-ng/ui.mjs':
    'class a {}\nclass b {}\nexport { a as ButtonComponent, b as ModalService };\n',
};

const VIOLATING: readonly Case[] = [
  {
    name: 'an aliased HttpClient',
    rule: 'http-through-core',
    code: "import { HttpClient as H } from '@angular/common/http';\nexport type P = H;\n",
    found: 'HttpClient',
  },
  {
    name: 'fetch with a template literal',
    rule: 'http-through-core',
    code: 'export const p = (id: string) => window.fetch(`/api/${id}`);\n',
    found: 'fetch',
  },
  {
    name: 'a socket',
    rule: 'http-through-core',
    code: "export const p = () => [new WebSocket('/w'), new EventSource('/e')];\n",
    found: 'new EventSource',
  },
  {
    name: 'an httpResource',
    rule: 'http-through-core',
    code: "import { httpResource } from '@angular/common/http';\nexport const p = httpResource;\n",
    found: 'httpResource',
  },
  {
    name: 'an XMLHttpRequest',
    rule: 'http-through-core',
    code: 'export const p = () => new XMLHttpRequest();\n',
    found: 'new XMLHttpRequest',
  },
  {
    name: 'fetch with a variable url',
    rule: 'http-through-core',
    code: 'export const p = (url: string) => fetch(url);\n',
    found: 'fetch',
  },
  {
    name: 'bare dialogs',
    rule: 'no-native-dialogs',
    code: "export const p = () => confirm('?') && prompt('?');\n",
    found: 'confirm',
  },
  {
    name: 'a wrapped window',
    rule: 'no-native-dialogs',
    code: 'export const p = () => [(window as Window).alert(1), window!.alert(2), (globalThis).alert(3)];\n',
    found: 'window.alert x3',
  },
  {
    name: 'a duplicated component',
    rule: 'ui-ng-first',
    code: component('Button'),
    found: 'Button duplicates ButtonComponent',
  },
  {
    name: 'inline template and styles',
    rule: 'separate-component-files',
    code: component('P', "template: '<p></p>', styles: []"),
    found: 'inline styles',
  },
  {
    name: 'a grafana import',
    rule: 'telemetry-through-package',
    code: "export const p = () => import('@grafana/faro-web-sdk');\n",
    found: '@grafana/faro-web-sdk',
  },
  {
    name: 'native dialogs',
    rule: 'no-native-dialogs',
    code: "export const p = () => window.confirm('?') && globalThis['prompt']('?');\n",
    found: 'window.prompt',
  },
];

const CLEAN = [
  "import { HttpHeaders } from '@angular/common/http';",
  "import { initTelemetry } from '@ferrlabs/telemetry';",
  "// fetch('/x'); window.alert(1); new WebSocket('/w'); import '@grafana/faro-web-sdk';",
  'const text = "HttpClient fetch(\'/x\') window.alert template: @grafana/faro";',
  'const options = { template: text, styles: [] };',
  'export const p = (fetch: (url: URL) => void, url: URL, api: { alert(): void }) => {',
  '  fetch(url);',
  '  api.alert();',
  '  const confirm = () => true;',
  '  confirm();',
  '  class Dialog { confirm() { return this.confirm(); } }',
  "  import('./prompt').then(({ prompt }) => prompt());",
  '  return [options, HttpHeaders, initTelemetry];',
  '};',
  component('CustomCard').replace("import { Component } from '@angular/core';", ''),
].join('\n');

describe('content rules', () => {
  it('accepts comments, strings and look-alikes', async () => {
    const root = createProject({ ...base, ...UI_NG, [PAGE]: CLEAN });
    await expect(failure(root, layers)).resolves.toBe('');
  });

  it.each(VIOLATING)('$rule reports $name', async ({ rule, code, found }) => {
    const root = createProject({ ...base, ...UI_NG, [PAGE]: code });
    const message = await failure(root, layers);
    expect(message).toContain(`${rule} (fix: `);
    expect(message).toContain(`${PAGE}: ${found}`);
  });

  it('fails when a baselined file gains findings', async () => {
    const root = createProject({
      ...base,
      [PAGE]: `export const p = () => [fetch('/a'), fetch('/b')];\n${component('P', "template: ''")}`,
      'architecture-baseline.json': JSON.stringify({
        'http-through-core': [`${PAGE}: fetch`],
        'separate-component-files': [`${PAGE}: inline styles`],
      }),
    });
    const message = await failure(root, layers);
    expect(message).toContain(`${PAGE}: fetch x2`);
    expect(message).toContain(`${PAGE}: inline template`);
    expect(message).toContain(`http-through-core: ${PAGE}: fetch`);
    expect(message).toContain(`separate-component-files: ${PAGE}: inline styles`);
  });

  it('only lets a local binding cover calls inside its scope', async () => {
    const code = [
      'export const covered = (confirm: () => void) => {',
      '  for (const fetch of [() => 1]) fetch();',
      '  return () => confirm();',
      '};',
      'export function other() {',
      '  { const prompt = () => 1; prompt(); }',
      "  return [confirm('?'), prompt('?'), fetch('/x')];",
      '}',
      'export type Alerting = (alert: string) => void;',
      "export const last = () => alert('?');",
    ].join('\n');
    const message = await failure(createProject({ ...base, [PAGE]: code }), layers);
    for (const finding of ['confirm', 'prompt', 'alert', 'fetch']) {
      expect(message).toMatch(new RegExp(`${PAGE}: ${finding}$`, 'm'));
    }
    expect(message).not.toMatch(/ x\d/);
  });

  it('lets core use HttpClient and fetch', async () => {
    const root = createProject({
      'src/app/core/a.ts':
        "import { HttpClient } from '@angular/common/http';\nexport const a = [HttpClient, () => fetch('/x')];\n",
      [PAGE]: 'export const p = 1;\n',
    });
    await expect(failure(root, layers)).resolves.toBe('');
  });
});

describe('ui-ng-first resolution', () => {
  const duplicate = { ...base, [PAGE]: component('ButtonComponent') };

  it('is skipped when the app does not depend on ui-ng', async () => {
    await expect(failure(createProject(duplicate), layers)).resolves.toBe('');
  });

  it('fails when ui-ng is declared but cannot be resolved', async () => {
    const installed = Object.fromEntries(
      Object.entries(UI_NG).filter(([path]) => !path.endsWith('ui.mjs')),
    );
    const root = createProject({ ...duplicate, ...installed });
    await expect(failure(root, layers)).resolves.toContain('cannot be resolved');
  });

  it('fails when the bundle exposes no component', async () => {
    const root = createProject({
      ...duplicate,
      ...UI_NG,
      'node_modules/@ferrlabs/ui-ng/ui.mjs': 'export const x = 1;\n',
    });
    await expect(failure(root, layers)).resolves.toContain('No *Component export');
  });
});
