import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { angularJit } from './vitest.angular-jit.mts';

const specs = [
  'src/**/*.spec.ts',
  'markdown/**/*.spec.ts',
  'docs/**/*.spec.ts',
  'site-locale/**/*.spec.ts',
];
const domSpecs = ['src/**/*.dom.spec.ts', 'site-locale/**/*.dom.spec.ts'];

export default defineConfig({
  plugins: [angularJit()],
  resolve: {
    alias: [
      {
        find: /^@ferrlabs\/ui-ng$/,
        replacement: fileURLToPath(new URL('./src/public-api.ts', import.meta.url)),
      },
    ],
  },
  oxc: {
    decorator: { legacy: true },
  },
  test: {
    execArgv: ['--no-experimental-webstorage'],
    css: {
      include: [
        /tokens\.css/,
        /global\.css/,
        /status-bars\.component\.css/,
        /sidebar-item\.component\.css/,
        /\/landing\/landing[a-z.-]*\.css/,
      ],
    },
    projects: [
      {
        extends: true,
        test: { name: 'unit', environment: 'node', include: specs, exclude: domSpecs },
      },
      {
        extends: true,
        test: { name: 'dom', environment: 'jsdom', include: domSpecs },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['lcov'],
      include: ['src/**/*.ts', 'markdown/**/*.ts', 'docs/**/*.ts', 'site-locale/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'markdown/**/*.spec.ts',
        'docs/**/*.spec.ts',
        'site-locale/**/*.spec.ts',
      ],
    },
  },
});
