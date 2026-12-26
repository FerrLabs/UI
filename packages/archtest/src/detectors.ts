import ts from 'typescript';
import type { RuleName } from './rules.js';
import {
  componentDecorator,
  globalName,
  literalText,
  localBindings,
  moduleSpecifier,
  unwrap,
  windowMember,
} from './syntax.js';

export interface Detector {
  readonly rule: RuleName;
  readonly appliesTo: (file: string) => boolean;
  readonly find: (nodes: readonly ts.Node[]) => readonly string[];
}

const HTTP_MODULE = '@angular/common/http';
const HTTP_APIS = ['HttpClient', 'httpResource'];
const CONNECTIONS = new Set(['WebSocket', 'EventSource', 'XMLHttpRequest']);
const DIALOGS = new Set(['alert', 'confirm', 'prompt']);

function angularHttpUses(nodes: readonly ts.Node[]): readonly string[] {
  return nodes.flatMap((node) => {
    if (!ts.isImportDeclaration(node) || literalText(node.moduleSpecifier) !== HTTP_MODULE) {
      return [];
    }
    const bindings = node.importClause?.namedBindings;
    if (!bindings) return [];
    if (ts.isNamedImports(bindings)) {
      return bindings.elements
        .map((item) => (item.propertyName ?? item.name).text)
        .filter((name) => HTTP_APIS.includes(name));
    }
    return HTTP_APIS.filter((api) =>
      nodes.some(
        (other) =>
          ts.isPropertyAccessExpression(other) &&
          other.name.text === api &&
          ts.isIdentifier(other.expression) &&
          other.expression.text === bindings.name.text,
      ),
    );
  });
}

function calledGlobal(
  node: ts.CallExpression,
  isLocal: (use: ts.Identifier) => boolean,
): { readonly name: string; readonly bare: boolean } | undefined {
  const callee = unwrap(node.expression);
  if (ts.isIdentifier(callee)) {
    return isLocal(callee) ? undefined : { name: callee.text, bare: true };
  }
  const member = windowMember(callee);
  return member === undefined ? undefined : { name: member, bare: false };
}

function rawConnections(nodes: readonly ts.Node[]): readonly string[] {
  const isLocal = localBindings(nodes);
  return nodes.flatMap((node) => {
    if (ts.isCallExpression(node)) {
      return calledGlobal(node, isLocal)?.name === 'fetch' ? ['fetch'] : [];
    }
    if (ts.isNewExpression(node)) {
      const name = globalName(node.expression);
      return name !== undefined && CONNECTIONS.has(name) ? [`new ${name}`] : [];
    }
    return [];
  });
}

function inlineComponentParts(nodes: readonly ts.Node[]): readonly string[] {
  return nodes.flatMap((node) => {
    if (!ts.isClassDeclaration(node)) return [];
    const metadata = componentDecorator(node)?.arguments[0];
    if (!metadata || !ts.isObjectLiteralExpression(metadata)) return [];
    return metadata.properties.flatMap((property) => {
      const name = property.name;
      if (!name || !(ts.isIdentifier(name) || ts.isStringLiteral(name))) return [];
      return name.text === 'template' || name.text === 'styles' ? [`inline ${name.text}`] : [];
    });
  });
}

function grafanaImports(nodes: readonly ts.Node[]): readonly string[] {
  return nodes.flatMap((node) => {
    const specifier = moduleSpecifier(node);
    return specifier?.startsWith('@grafana/') ? [specifier] : [];
  });
}

function nativeDialogs(nodes: readonly ts.Node[]): readonly string[] {
  const isLocal = localBindings(nodes);
  return nodes.flatMap((node) => {
    const member = windowMember(node);
    if (member !== undefined && DIALOGS.has(member)) return [`window.${member}`];
    if (!ts.isCallExpression(node)) return [];
    const called = calledGlobal(node, isLocal);
    return called?.bare && DIALOGS.has(called.name) ? [called.name] : [];
  });
}

function duplicatedComponents(shared: ReadonlySet<string>): Detector['find'] {
  return (nodes) =>
    nodes.flatMap((node) => {
      if (!ts.isClassDeclaration(node) || !componentDecorator(node) || !node.name) return [];
      const name = node.name.text;
      const canonical = name.endsWith('Component') ? name : `${name}Component`;
      return shared.has(canonical) ? [`${name} duplicates ${canonical}`] : [];
    });
}

const everywhere = (): boolean => true;

export function detectors(sharedComponents: ReadonlySet<string>): readonly Detector[] {
  return [
    {
      rule: 'http-through-core',
      appliesTo: (file) => /^src\/app\/(pages|layout|shared)\//.test(file),
      find: (nodes) => [...angularHttpUses(nodes), ...rawConnections(nodes)],
    },
    {
      rule: 'ui-ng-first',
      appliesTo: everywhere,
      find: duplicatedComponents(sharedComponents),
    },
    { rule: 'separate-component-files', appliesTo: everywhere, find: inlineComponentParts },
    { rule: 'telemetry-through-package', appliesTo: everywhere, find: grafanaImports },
    { rule: 'no-native-dialogs', appliesTo: everywhere, find: nativeDialogs },
  ];
}
