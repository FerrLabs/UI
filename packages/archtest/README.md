# @ferrlabs/archtest

Architecture tests for FerrLabs Angular apps, built on [ArchUnitTS](https://github.com/LukasNiessen/ArchUnitTS).

```bash
pnpm add -D @ferrlabs/archtest
```

## Usage

With vitest or `ng test`, in `src/architecture.spec.ts`:

```ts
import { it } from 'vitest';
import { checkArchitecture } from '@ferrlabs/archtest';

it(
  'respects the architecture',
  () => checkArchitecture({ layers: ['core', 'shared', 'pages'] }),
  60_000,
);
```

With `node --test`:

```ts
import { test } from 'node:test';
import { checkArchitecture } from '@ferrlabs/archtest';

test('architecture', () => checkArchitecture({ layers: ['core', 'shared', 'pages'] }));
```

`checkArchitecture` resolves when the project is clean and throws `ArchitectureError` otherwise.

| Option   | Value                                                                                |
| -------- | ------------------------------------------------------------------------------------ |
| `layers` | Which of `core`, `shared`, `layout`, `pages` exist under `src/app`. Must match them. |
| `root`   | App folder holding `tsconfig.json` and `package.json`. Defaults to `process.cwd()`.  |

The analysed files are the ones under `src/` reachable from `tsconfig.json` and its references.
`*.spec.ts` and `*.test.ts` are not checked.

The app `tsconfig.json` is parsed by TypeScript 5.9, whatever version the app uses, so an option or
`lib` value that only TypeScript 6 knows makes the check fail.

## Rules

A layer rule applies only when its layers are declared.

| Rule                        | Forbids                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `core-is-foundation`        | `core` importing anything in `src/app` but `core` and `i18n`, even through a file outside `src/app`                |
| `shared-below-features`     | `shared` importing anything in `src/app` but `shared`, `core` and `i18n`, even the same way                        |
| `pages-are-leaves`          | importing `pages` from anywhere but `src/*.ts`, `src/app/*.ts` and `pages`                                         |
| `pages-not-on-layout`       | `pages` importing `layout`                                                                                         |
| `no-runtime-cycles`         | every value import that is part of a cycle. Lazy `import()` and type imports are ignored                           |
| `http-through-core`         | `HttpClient`, `httpResource`, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` in `pages`, `layout`, `shared` |
| `ui-ng-first`               | a local component named like a `@ferrlabs/ui-ng` one. Skipped when the app does not depend on ui-ng                |
| `separate-component-files`  | inline `template` or `styles` in `@Component`                                                                      |
| `telemetry-through-package` | `@grafana/*` imports                                                                                               |
| `no-native-dialogs`         | native `alert`, `confirm`, `prompt`, bare or on `window` and `globalThis`                                          |

A type import must be written `import type` or with `type` on every specifier. An interface imported
without it counts as a value import.

## Baseline

Known violations live in `architecture-baseline.json` next to `tsconfig.json`. The check fails on a
violation that is not listed, on a listed one that no longer occurs, and on an unknown rule name.

```bash
ARCHTEST_UPDATE_BASELINE=1 pnpm test
```

rewrites the file. It is refused when `CI` is set.

Import keys are `source -> target`. Other keys are `file: finding`, with `xN` when the file holds it
N times, so one more occurrence fails.
