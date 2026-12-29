import { defineConfig } from 'vitest/config';
import { angularJit } from './vitest.angular-jit.mts';

export default defineConfig({
  plugins: [angularJit()],
  oxc: {
    decorator: { legacy: true },
  },
  test: {
    include: ['src/**/*.spec.ts', 'markdown/**/*.spec.ts', 'docs/**/*.spec.ts'],
    environment: 'node',
    css: {
      include: [
        /tokens\.css/,
        /global\.css/,
        /status-bars\.component\.css/,
        /sidebar-item\.component\.css/,
        /\/landing\/landing[a-z.-]*\.css/,
      ],
    },
    coverage: {
      provider: 'v8',
      reporter: ['lcov'],
      include: ['src/**/*.ts', 'markdown/**/*.ts', 'docs/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'markdown/**/*.spec.ts', 'docs/**/*.spec.ts'],
    },
  },
});
