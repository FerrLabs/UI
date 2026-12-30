# @ferrlabs/ui-foundation

Framework-agnostic FerrLabs design foundation. Bundles together what was
previously three separate packages (`@ferrlabs/ui-icons`,
`@ferrlabs/styles`, `@ferrlabs/ui-tailwind`) so consumers install one
package instead of three. Tracked under UI#105.

## What's in here

| Subpath                                     | What                                                              | Used by                  |
| ------------------------------------------- | ----------------------------------------------------------------- | ------------------------ |
| `@ferrlabs/ui-foundation/icons`             | SVG icon set as raw strings (Lucide-inspired stroke icons)        | React + Astro            |
| `@ferrlabs/ui-foundation/styles/global.css` | Base stylesheet — fonts + Tailwind import + brand tokens          | Every app's `global.css` |
| `@ferrlabs/ui-foundation/styles/tokens.css` | Brand color + typography tokens (consumed via `@theme`)           | apps/sites               |
| `@ferrlabs/ui-foundation/styles/icons.css`  | Icon hover animations (`fi-*` classes), pulled in by `tokens.css` | apps/sites               |

## Icon animations

Icons carry optional `fi-*` classes. They are static until an ancestor gets the `fi-play` class, which `@ferrlabs/ui-ng` adds on pointer enter or keyboard focus and removes once every animation inside it has finished, so a run is never cut short or restarted. It is wired on sidebar, menu and project switcher items through `flrIconPlay`. Every animation starts and ends at the icon's resting state. `prefers-reduced-motion: reduce` disables them.

## Style presets

`data-style` on `<html>` selects a preset of token overrides, the same way
`data-theme="dark"` selects the dark palette. The two combine freely. No attribute
is the default editorial look.

| `data-style` | Radii (control / card / modal) | Font     | `--font-display-weight` | `--control-height` |
| ------------ | ------------------------------ | -------- | ----------------------- | ------------------ |
| (none)       | 8px / 16px / 24px              | Fraunces | 900                     | 40px               |
| `precision`  | 4px / 4px / 6px                | Geist    | 700                     | 36px               |
| `soft`       | 8px / 12px / 16px              | Geist    | 700                     | 36px               |

`--font-display-weight` is the weight of display titles (page header title, site navbar and footer
wordmark). Each preset sets it to a weight its font ships, so a title never falls back to a
synthesised or lighter face.

`--control-height` is the `md` height of buttons, inputs, selects, search fields,
multi-selects and submit buttons. `sm` and `lg` are 8px below and above it.

```html
<html data-style="precision" data-theme="dark"></html>
```

## Usage

### React app

```ts
import { icons, type IconName } from '@ferrlabs/ui-foundation/icons';
```

```css
/* app/src/index.css */
@import '@ferrlabs/ui-foundation/styles/global.css';
```

### Astro site

```astro
---
import { icons } from '@ferrlabs/ui-foundation/icons';
---
<div set:html={icons.shield} />
```

```css
/* site/src/styles/global.css */
@import '@ferrlabs/ui-foundation/styles/global.css';
```

## Theme tokens

`tokens.css` owns these tokens and flips them with `data-theme="dark"` (the dark block re-declares them, so an app `:root` rule cannot pin them to a light value).

| Token                                        | Light                     | Dark                                    |
| -------------------------------------------- | ------------------------- | --------------------------------------- |
| `--color-fg`, `--color-fg-2`, `--color-fg-3` | `--color-ink`, `-2`, `-3` | same aliases, resolve to the dark ink   |
| `--color-bg`, `--color-bg-2`                 | `--color-paper`, `-2`     | same aliases, resolve to the dark paper |
| `--color-accent-soft`                        | 12% of `--color-accent`   | 20% of `--color-accent`                 |
| `--color-control-tint`                       | 7% of `--color-ink`       | same mix, resolves to the dark ink      |
| `--shadow-card`                              | soft two-layer shadow     | hairline ring plus a deeper drop shadow |
| `--shadow-overlay`                           | menu and popover shadow   | hairline ring plus a deeper drop shadow |
| `--shadow-modal`                             | modal and drawer shadow   | hairline ring plus a deeper drop shadow |

The app rail is dark in both themes: the light theme sets `--color-app-rail` and `--color-app-rail-hover` to a near-black, and the dark block moves them onto the graphite scale. The dark palette is a neutral graphite with three surface levels: `--color-app-sidebar` and `--color-app-rail` sit one step darker than the page (`--color-paper`), and `--color-card` / `--color-paper-2` one step lighter. The dark block also sets `--color-scrim`, the backdrop behind modals, drawers and the mobile sidebar; without it those components keep their built-in slate scrim.

`--color-accent-soft` is transparent-based, so it tints whatever surface it sits on. Keep text on it as `--color-fg` or `--color-accent`.

`--color-control-tint` is the hover, open and touch-rest background of quiet controls (`variant="quiet"` on `flr-input` and `flr-combobox`). It is transparent-based too, so it stays visible on the page and on a card in both themes. Use it for local triggers that sit next to quiet fields.

Apps alias their local names onto these tokens (`--bg: var(--color-bg)`) and must not redefine `--color-fg*`, `--color-bg*`, `--color-accent-soft`, `--color-control-tint` or the `--shadow-*` tokens with literals: a literal stays light under the dark theme.

## Label tokens

Section markers (sidebar and menu group titles, divider and stat labels, switcher panel titles,
footer column titles, table group heads, code language labels) share one uppercase mono style:

| Token              | Value  | Use                        |
| ------------------ | ------ | -------------------------- |
| `--label-size`     | 11px   | Font size of a marker      |
| `--label-tracking` | 0.14em | Letter spacing of a marker |

Form labels, buttons, navigation links and tags are sentence case and do not use these tokens.

## Radius tokens

| Token              | Value | Tailwind utility  | Use                                                 |
| ------------------ | ----- | ----------------- | --------------------------------------------------- |
| `--radius-control` | 8px   | `rounded-control` | Buttons, inputs, selects, search, tabs, small chips |
| `--radius-card`    | 16px  | `rounded-card`    | Cards, menus, popovers, rail items                  |
| `--radius-modal`   | 24px  | `rounded-modal`   | Modals, switcher panels, large surfaces             |
| `--radius-full`    | 999px | `rounded-full`    | Switch, avatar, badges, status dots                 |

`--corner-shape` (`squircle`) is applied with `corner-shape` next to the tokenized radii. Browsers without `corner-shape` support (Chromium 139+ only for now) keep plain rounded corners.

`.btn-primary` and `.btn-ghost` use `--radius-control` and `--corner-shape`.

Both are at least 44px tall. `.btn-primary` fills with `--accent` and sets its text in `--color-on-accent`, white by default. White on the light accents is below WCAG AA (4.5:1) for 13px text: slate 14.6, indigo 4.47, violet 4.23, orange 3.02, sky 2.77, emerald 2.54, teal 2.49, amber 2.15. Declare `--color-on-accent` on `:root` (for example `#000000`) to change it.

## Deprecated

The `.eyebrow` class in `global.css` still works and is removed in the next major. Do not add new
uses: drop the kicker line and let the heading carry the meaning.

## Migration from old packages

The old packages (`@ferrlabs/ui-icons`, `@ferrlabs/styles`,
`@ferrlabs/ui-tailwind`) keep working as re-export shells during the
transition window — change imports at your own pace. New consumers
should target `@ferrlabs/ui-foundation` directly.

## License

Licensed under either of [Apache-2.0](LICENSE-APACHE) or [MIT](LICENSE-MIT), at your option.

The `languages` icon is taken from [Lucide](https://lucide.dev) (ISC License, Copyright (c) Lucide Contributors) and the `github` icon is the GitHub mark from [Octicons](https://primer.style/octicons) (MIT License, Copyright (c) GitHub Inc.). The GitHub mark is a trademark of GitHub and is only meant to link to GitHub.

The Fraunces, DM Mono and Geist fonts are not covered by this license. They are pulled in through the `@fontsource/fraunces`, `@fontsource/dm-mono` and `@fontsource/geist-sans` dependencies and stay under the SIL Open Font License 1.1, whose text ships in each of those packages.
