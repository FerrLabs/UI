import { constructorParametersDownlevelTransform } from '@angular/compiler-cli/private/tooling';
import ts from 'typescript';
import type { Plugin } from 'vite';

const SIGNAL_API = /\b(?:input|model)(?:\.required)?\s*[<(]/;

export function angularJit(): Plugin {
  return {
    name: 'ui-ng:angular-jit',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0];
      if (!file.endsWith('.ts') || file.endsWith('.spec.ts') || file.includes('node_modules')) {
        return null;
      }
      if (!SIGNAL_API.test(code)) return null;

      const options: ts.CompilerOptions = {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        experimentalDecorators: true,
        useDefineForClassFields: false,
        noResolve: true,
        noLib: true,
        sourceMap: true,
      };
      const host = ts.createCompilerHost(options);
      const readFile = host.readFile.bind(host);
      host.getSourceFile = (name, languageVersion) =>
        name === file
          ? ts.createSourceFile(name, code, languageVersion, true)
          : ts.createSourceFile(
              name,
              name === file ? code : (readFile(name) ?? ''),
              languageVersion,
              true,
            );
      let output = '';
      let map: string | undefined;
      host.writeFile = (name, text) => {
        if (name.endsWith('.map')) map = text;
        else if (name.endsWith('.js')) output = text;
      };
      const program = ts.createProgram([file], options, host);
      program.emit(undefined, undefined, undefined, false, {
        before: [constructorParametersDownlevelTransform(program)],
      });
      return { code: output, map: map ?? null };
    },
  };
}
