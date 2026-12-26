import ts from 'typescript';

export function descendants(node: ts.Node): readonly ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (child: ts.Node): void => {
    found.push(child);
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return found;
}

export function literalText(node: ts.Node | undefined): string | undefined {
  return node && ts.isStringLiteralLike(node) ? node.text : undefined;
}

export function moduleSpecifier(node: ts.Node): string | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return literalText(node.moduleSpecifier);
  }
  if (ts.isExternalModuleReference(node)) return literalText(node.expression);
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    return literalText(node.argument.literal);
  }
  if (!ts.isCallExpression(node)) return undefined;
  const loadsModule =
    node.expression.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(node.expression) && node.expression.text === 'require');
  return loadsModule ? literalText(node.arguments[0]) : undefined;
}

export function unwrap(node: ts.Expression): ts.Expression {
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isTypeAssertionExpression(node)
  ) {
    return unwrap(node.expression);
  }
  return node;
}

function bindsName(node: ts.Node): node is ts.Node & { readonly name?: ts.Node } {
  return (
    ts.isVariableDeclaration(node) ||
    ts.isParameter(node) ||
    ts.isBindingElement(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isClassDeclaration(node) ||
    ts.isImportClause(node) ||
    ts.isImportSpecifier(node) ||
    ts.isNamespaceImport(node) ||
    ts.isImportEqualsDeclaration(node)
  );
}

function opensScope(node: ts.Node): boolean {
  return (
    ts.isSourceFile(node) ||
    ts.isBlock(node) ||
    ts.isModuleBlock(node) ||
    ts.isCaseBlock(node) ||
    ts.isCatchClause(node) ||
    ts.isForStatement(node) ||
    ts.isForInStatement(node) ||
    ts.isForOfStatement(node) ||
    ts.isFunctionLike(node)
  );
}

function scopeOf(declaration: ts.Node): ts.Node | undefined {
  return ts.isFunctionExpression(declaration)
    ? declaration
    : ts.findAncestor(declaration.parent, opensScope);
}

export function localBindings(nodes: readonly ts.Node[]): (use: ts.Identifier) => boolean {
  const scopes = new Map<string, Set<ts.Node>>();
  for (const node of nodes.filter(bindsName)) {
    const scope = scopeOf(node);
    if (!scope || !node.name || !ts.isIdentifier(node.name)) continue;
    scopes.set(node.name.text, (scopes.get(node.name.text) ?? new Set<ts.Node>()).add(scope));
  }
  return (use) =>
    ts.findAncestor(use, (node) => scopes.get(use.text)?.has(node) ?? false) !== undefined;
}

export function bindsOnlyTypes(node: ts.Node): boolean {
  if (ts.isImportDeclaration(node)) {
    const bindings = node.importClause?.namedBindings;
    if (node.importClause?.name || !bindings || !ts.isNamedImports(bindings)) return false;
    return bindings.elements.length > 0 && bindings.elements.every((element) => element.isTypeOnly);
  }
  if (!ts.isExportDeclaration(node)) return false;
  const clause = node.exportClause;
  if (!clause || !ts.isNamedExports(clause)) return false;
  return clause.elements.length > 0 && clause.elements.every((element) => element.isTypeOnly);
}

export function globalName(node: ts.Expression): string | undefined {
  const target = unwrap(node);
  return ts.isIdentifier(target) ? target.text : windowMember(target);
}

export function windowMember(node: ts.Node): string | undefined {
  if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return undefined;
  const owner = unwrap(node.expression);
  if (!ts.isIdentifier(owner) || !['window', 'globalThis'].includes(owner.text)) return undefined;
  return ts.isPropertyAccessExpression(node)
    ? node.name.text
    : literalText(node.argumentExpression);
}

export function componentDecorator(node: ts.ClassDeclaration): ts.CallExpression | undefined {
  return ts
    .getDecorators(node)
    ?.map((decorator) => decorator.expression)
    .filter(ts.isCallExpression)
    .find((call) => ts.isIdentifier(call.expression) && call.expression.text === 'Component');
}
