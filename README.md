<div align="center">

<h1><img src=".github/logo.svg" alt="" width="48" height="48" align="absmiddle"> UI</h1>

**The FerrLabs design system.**

Angular components, site chrome, and the framework-agnostic foundation of tokens,<br />
fonts and icons. One source for every product surface, so nothing gets rebuilt per app.

[![CI](https://github.com/FerrLabs/UI/actions/workflows/ci.yml/badge.svg)](https://github.com/FerrLabs/UI/actions/workflows/ci.yml)
[![Quality Gate](https://sonar.ferrlabs.com/api/project_badges/measure?project=UI&metric=alert_status&token=sqb_7d6cc1066e2478f22cf47dc08aca4991295c4039)](https://sonar.ferrlabs.com/dashboard?id=UI)
[![Maintainability](https://sonar.ferrlabs.com/api/project_badges/measure?project=UI&metric=sqale_rating&token=sqb_7d6cc1066e2478f22cf47dc08aca4991295c4039)](https://sonar.ferrlabs.com/dashboard?id=UI)
[![License](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue)](#license)
[![Storybook](https://img.shields.io/badge/storybook-internal-ff4785)](https://storybook.ferrlabs)

[Storybook](https://storybook.ferrlabs) (VPN-only) | [Changelog](https://ferrlabs.com/changelog/) | [FerrLabs](https://github.com/FerrLabs)

</div>

## Packages

| Package                                      | Name                      | Role                                                                                                                    |
| -------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [`packages/ui-ng`](packages/ui-ng)           | `@ferrlabs/ui-ng`         | Angular components: app chrome, forms, surfaces, overlays, plus a `docs` entry point carrying the versioned-docs engine |
| [`packages/foundation`](packages/foundation) | `@ferrlabs/ui-foundation` | Design tokens, self-hosted Fraunces and DM Mono, SVG icons. Framework-agnostic                                          |
| [`packages/telemetry`](packages/telemetry)   | `@ferrlabs/telemetry`     | Grafana Faro setup shared by every front: opt-out, fail-closed redaction, Angular `ErrorHandler`                        |
| [`packages/archtest`](packages/archtest)     | `@ferrlabs/archtest`      | Architecture tests for Angular apps: layer boundaries, runtime cycles, design system conventions                        |
| [`packages/showcase`](packages/showcase)     | `@ferrlabs/ui-showcase`   | Storybook on `@storybook/angular`. Private, shipped as a container image                                                |

`@ferrlabs/ui-react` and `@ferrlabs/ui-astro` are both gone. Every product frontend and every
marketing site is Angular now, and neither package had a consumer left, so they were removed
rather than kept as second and third component surfaces inviting drift. Site chrome lives in
`@ferrlabs/ui-ng` as `SiteNavbar`, `SiteFooter` and `SiteShell`, wired through
`provideSiteChrome`. The history is in git, and the published versions stay installable.

## Consumption

```json
{
  "dependencies": {
    "@ferrlabs/ui-ng": "workspace:*",
    "@ferrlabs/ui-foundation": "workspace:*"
  }
}
```

Published to npmjs.com under the `@ferrlabs` scope. `@ferrlabs/ui-ng` and `@ferrlabs/ui-foundation` install without a token.

```ts
import { ButtonComponent, PaginationComponent, ShellComponent } from '@ferrlabs/ui-ng';
import { DocsLayoutComponent } from '@ferrlabs/ui-ng/docs';
```

## The rule

If a product needs a Button, an Input, a Sidebar, a Modal or a Pagination, it imports it from
here. If the component does not exist yet, it gets added here in its own PR and then consumed.
Inlining a one-off copy in the app is not an option, including as a temporary measure.

This is not hypothetical. Four apps carried a private copy of the same editorial chrome and the
copies drifted apart. Code review rejects new local components that duplicate something upstream.

Confirmations, validations and prompts always use the shared `Modal`. Never `window.alert`,
`window.confirm` or `window.prompt`: the browser dialog is off-brand, not themeable, blocks the
event loop, and cannot be driven in tests.

## Design tokens

```css
@import '@ferrlabs/ui-foundation/styles/global.css';
```

That pulls Tailwind v4, the fonts and the tokens in one go. Tokens alone, when the app imports
Tailwind itself:

```css
@import '@ferrlabs/ui-foundation/styles/tokens.css';
```

One product, one accent, never mixed:

| Product    | Accent            |
| ---------- | ----------------- |
| FerrLabs   | slate `#1e293b`   |
| FerrFlow   | orange `#e8733a`  |
| FerrVault  | emerald `#10b981` |
| FerrTrack  | indigo `#6366f1`  |
| FerrGrowth | violet `#8b5cf6`  |
| FerrFleet  | amber `#f59e0b`   |
| FerrLens   | teal `#14b8a6`    |
| FerrMail   | sky `#0ea5e9`     |
| Teams      | slate `#64748b`   |
| Admin      | rose `#e11d48`    |

`brandApps()` builds the app switcher from `window.__ENV.apps`, one URL per id, and drops every
entry whose URL is missing or empty. FerrMail (`ferrmail`), Teams (`teams`), Admin (`admin`) and
Storybook (`storybook`) are internal: only the VPN deployments set their URL, so public deployments
never list them. Admin and Storybook sit under a Tools heading. `DEFAULT_APPS` stays the five public
products.

```ts
window.__ENV = {
  apps: {
    ferrlabs: 'https://app.ferrlabs',
    teams: 'https://teams.ferrlabs',
    admin: 'https://admin.ferrlabs',
    storybook: 'https://storybook.ferrlabs',
  },
};
```

Components read `--color-accent`, so a product gets its hue by setting one token rather than by
theming each component.

## Develop

```bash
pnpm install
pnpm build        # topological, foundation before ui-ng
pnpm typecheck
```

Storybook, which is also the fastest way to see a component you are changing:

```bash
pnpm --filter @ferrlabs/ui-showcase storybook
```

## License

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or https://www.apache.org/licenses/LICENSE-2.0)
- MIT license ([LICENSE-MIT](LICENSE-MIT) or https://opensource.org/licenses/MIT)

at your option. Both `@ferrlabs/ui-ng` and `@ferrlabs/ui-foundation` are published on npmjs.com and install without a token.

The Fraunces, DM Mono and Geist fonts that `@ferrlabs/ui-foundation` loads come from the `@fontsource/fraunces`, `@fontsource/dm-mono` and `@fontsource/geist-sans` packages. They are licensed separately under the SIL Open Font License 1.1, which ships inside those packages, and are not covered by the license above.

### Contribution

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.
