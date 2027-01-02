# @ferrlabs/ui-ng

FerrLabs design system — **Angular 22** components (standalone, signals, zoneless).

Sibling of `@ferrlabs/ui-react`: same design language, same tokens. Visual
parity comes from the shared, framework-agnostic
[`@ferrlabs/ui-foundation`](../foundation) (token CSS variables + Tailwind
layers) — `ui-ng` ships no design values of its own, it reads
`--color-accent`, `--color-fg`, `--font-mono`, etc.

> **Status: WIP.** Scaffold + first primitive (`Button`). The rest of the
> ~40 primitives + app chrome are being ported surface-by-surface during the
> React → Angular migration. At the end of the migration this becomes the only
> component library and is renamed to `@ferrlabs/ui`.

## Install

```bash
pnpm add @ferrlabs/ui-ng @ferrlabs/ui-foundation
```

Pull the tokens once (e.g. in your global stylesheet or Tailwind entry):

```css
@import '@ferrlabs/ui-foundation/styles/tokens.css';
```

## Usage

```ts
import { ButtonComponent } from '@ferrlabs/ui-ng';

@Component({
  imports: [ButtonComponent],
  template: `
    <flr-button variant="primary" size="md" (pressed)="save()">Save</flr-button>
    <flr-button variant="ghost" [loading]="saving()">Saving…</flr-button>
    <flr-button variant="danger" href="/delete">Delete</flr-button>
  `,
})
export class Demo {}
```

## Shell on narrow viewports

At `max-width: 880px` `flr-shell` takes the sidebar out of the layout and shows a
menu button in the topbar instead of the rail toggle. The button opens the sidebar
as an off-canvas drawer with the app switcher, the org switcher, the nav and the
user menu, always expanded whatever `collapsed` says.

While the drawer is open the rest of the shell is `inert`, focus moves into the
drawer and page scroll is locked. Escape, the backdrop, a nav item and a
`currentPath` change close it and return focus to the menu button. No setup is
needed. The drawer is announced as a dialog. Its name and the two button labels
are inputs, for translation:

```html
<flr-shell
  navLabel="Navigation"
  navOpenLabel="Ouvrir la navigation"
  navCloseLabel="Fermer la navigation"
/>
```

A standalone `flr-sidebar` gets the same drawer through `[(drawerOpen)]`; the
trigger and the `inert` handling are then yours.

## Site chrome

`flr-site-shell` renders the marketing site header, `<main>`, the footer and the language
suggestion banner from one `provideSiteChrome` config. `flr-site-navbar` is the header alone, for a
site that keeps its own shell.

```ts
provideSiteChrome(() => ({
  origin: 'https://example.com',
  logoSvg: LOGO_SVG,
  wordmark: 'example',
  locales: ['en', 'fr'],
  navLinks: [
    { label: $localize`:@@nav.pricing:Pricing`, href: '/pricing' },
    { label: 'GitHub', href: 'https://github.com/example', external: true },
  ],
  cta: { label: $localize`:@@nav.cta:Get started`, href: '/#cta' },
  footer: FOOTER,
  labels: {
    menu: $localize`:@@nav.menu:Menu`,
    close: $localize`:@@nav.close:Close`,
    openMenu: $localize`:@@nav.openMenu:Open menu`,
  },
}));
```

The active locale comes from `LOCALE_ID`. Internal links and the CTA get the locale prefix and a
trailing slash. A link to `github.com` renders as the GitHub mark, with its label as the accessible
name.

**Logo.** The logo is 28px high. Its width follows the `viewBox`, so a 48x28 mark stays 48x28. An
SVG without a `viewBox` is drawn 28x28.

**Menu on narrow viewports.** At `max-width: 880px` the links move into a modal `<dialog>`: focus
is trapped, Escape closes it, focus returns to the menu button and page scroll is locked while it
is open. It holds the links, the languages and the CTA. It closes by itself when the viewport
grows back to the desktop layout.

**Language choice.** Choosing a language, in the picker, in the menu or in the suggestion banner,
writes the locale code to `localStorage` under `lang-pref`. A site that redirects by browser
language must read that key first, so a visitor who picked a language is not redirected again. The
banner reads it too: on a page in the chosen language it suggests nothing, whatever the browser
language. A storage that refuses the write is ignored. Each language link also carries `data-lang`.

**Switching language without a page load.** Language links are real `href`s and load the page by
default. A site whose content, `<html lang>`, title and meta follow the router can hand the switch
to it by providing `SITE_LOCALE_NAVIGATE`:

```ts
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { SITE_LOCALE_NAVIGATE } from '@ferrlabs/ui-ng';

{
  provide: SITE_LOCALE_NAVIGATE,
  useFactory: () => {
    const router = inject(Router);
    return (url: string) => router.navigateByUrl(url);
  },
}
```

`flr-site-locale-picker` used on its own then calls it on a plain primary click when the link is on
the same origin and under the base href, with the address relative to the base href. The base href
is the one of the `LocationStrategy`, or the document base without one. The trailing slash of the
path is dropped, because the router does not match it: a link to `/fr/docs/?a=1#b` calls the
function with `/fr/docs?a=1#b`. A site that serves its pages with a trailing slash keeps it in the
address bar with Angular's `TrailingSlashPathLocationStrategy`. A click with a modifier
key, a middle click, a link with a `target` or to another origin, and a page without JavaScript
keep the browser navigation, and the page is loaded when the returned promise rejects. The picker
follows its `current` and `options` inputs, so the site updates them from the router.

`flr-site-navbar`, `flr-site-shell` and the suggestion banner read `LOCALE_ID` once, so their
language links load the page, with or without the token, unless `SITE_LOCALE_ROUTED` is `true` in
their injector. It says that the locale is scoped to the route, so the chrome is recreated with the
page. The `pageLoad` input forces a page load for one picker (`<flr-site-locale-picker pageLoad />`)
or one link (`a[flrSiteLocaleLink]`).

A site with its own navbar puts `SiteLocaleLinkDirective` on its language links, such as the list
shown in the menu when the picker is hidden. The link keeps its `href` and follows the same rules
as the picker: it remembers the choice under `lang-pref`, carries `data-lang`, and hands a plain
primary click to `SITE_LOCALE_NAVIGATE`. Without the token it loads the page.

```ts
import { SiteLocaleLinkDirective, type SiteLocaleOption } from '@ferrlabs/ui-ng';

@Component({
  selector: 'app-menu-languages',
  imports: [SiteLocaleLinkDirective],
  templateUrl: './menu-languages.component.html',
})
export class MenuLanguagesComponent {
  readonly options = input.required<readonly SiteLocaleOption[]>();
}
```

```html
@for (option of options(); track option.code) {
<a [flrSiteLocaleLink]="option.endonym" [locale]="option.code" [href]="option.href">
  {{ option.endonym }}
</a>
}
```

`flrSiteLocaleLink` takes the name of the language in that language and `locale` its code.

Provide the token only when the language follows the route. A site that loads its translations
once at startup and reads `LOCALE_ID` at bootstrap would change the address and keep the text. A
site that uses `$localize` gets both tokens, the translations, `<html lang>` and `og:locale` from
[`@ferrlabs/ui-ng/site-locale`](#language-switch-without-a-page-load-ferrlabsui-ngsite-locale).

**Pages that are not translated everywhere.** `localeAlternates` tells the shell, or the navbar,
what a page has in each locale. A string replaces the computed address, for a translation that
lives under another slug. `null` says the page does not exist in that locale: the language is
listed as not available instead of linking to a 404, its `hreflang` alternate is removed and the
banner does not suggest it. Locales left out keep the default.

```html
<flr-site-shell
  [title]="post.title"
  [localeAlternates]="{ fr: post.frenchSlug ? '/fr/journal/' + post.frenchSlug + '/' : null }"
>
  ...
</flr-site-shell>
```

**Skip link.** The shell starts with a "Skip to content" link, translated for the active locale,
that moves focus to `<main id="main">`.

**Built-in strings.** The language label, the skip link and the "not available" note come from
`LOCALE_CATALOG`, in the active locale. `labels.language`, `labels.skipToContent` and
`labels.localeUnavailable` replace them.

## Landing page

`flr-landing` renders a product home page from one content object, between the site header and
footer. The sections come in a fixed order: hero, proof strip, features, steps, plans, FAQ, closing
band. `proof`, `steps`, `plans` and `faq` are left out when they are `null`.

```ts
import { LandingComponent, type LandingContent } from '@ferrlabs/ui-ng';

const content: LandingContent = {
  hero: {
    title: 'Berth planning that follows the tide table.',
    lead: 'Plan arrivals on one board and share it with the harbour office.',
    primary: { label: 'Create a harbour', href: 'https://app.example.com/signup' },
    secondary: { label: 'See how it works', href: '#features' },
    visual: {
      kind: 'shot',
      name: 'board',
      alt: 'The berth board with the arrivals of the day.',
      wide: { width: 1440, height: 800 },
      narrow: { width: 390, height: 780 },
    },
  },
  proof: { label: 'Quaylog in four facts', facts: [{ value: '42 harbours', label: '...' }] },
  features: {
    title: 'What Quaylog does',
    items: [
      {
        title: 'Arrivals from the command line',
        body: 'The CLI books a berth from a script.',
        link: { label: 'Read the CLI guide', href: 'https://docs.example.com/cli' },
        visual: { kind: 'code', label: 'Terminal', lines: ['quaylog berth list', '', 'B4 free'] },
      },
    ],
  },
  steps: null,
  plans: null,
  faq: null,
  closing: {
    title: 'Plan your first week today.',
    lead: 'Create a harbour and add your berths.',
    action: { label: 'Create a harbour', href: 'https://app.example.com/signup' },
  },
};
```

```html
<flr-site-shell [title]="title" [description]="description">
  <flr-landing [content]="content" />
</flr-site-shell>
```

Every visible string comes from the content object, so a translated site builds one object per
locale. The page has one `h1`, the hero title. The other sections are named by their own title.
A long action label wraps inside its button, centred, and the button grows with it.

**Visuals.** A visual is a screenshot or a block of text lines.

- `kind: 'shot'` loads `/screenshots/<name>-<layout>-<theme>-<pixel width>.webp`. A site served
  under a sub-path, or one that keeps the files on another host, provides the folder:
  `{ provide: LANDING_SCREENSHOTS_PATH, useValue: 'https://cdn.example.com/shots' }`. For a shot named
  `board` that is 1440 wide and 390 narrow, the site serves six files: `board-wide-light-1440.webp`,
  `board-wide-light-2880.webp`, `board-narrow-light-780.webp` and the same three with `dark`. The
  narrow layout is used up to 640px. `width` and `height` are the CSS size of each layout and
  reserve the space before the image arrives. The dark files show under `html[data-theme='dark']`.
  The hero shot loads eagerly with a high fetch priority in both themes, so the displayed one is not
  delayed. The other shots load lazily, and their files for the hidden theme are not fetched.
- `kind: 'code'` shows `lines` in the mono font under `label`. Blank lines and indentation are
  kept, and a long line scrolls inside the block. While it overflows, the block is a tab stop and a
  region named by its label, so the keyboard can scroll it.

Use real screenshots of the running product, never a mock-up.

**Anchors.** The features section has `id="features"` unless `features.anchor` names another id.
The FAQ gets an id only from `faq.anchor`. The closing band has `id="cta"` unless `closing.anchor`
names another id. The ids of the section titles are generated, so they never meet an id of the site.

**Slots.** Four attributes place your own content in a section. Content without one of them is not
rendered.

| Attribute         | Where it goes                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `landing-hero`    | Under the hero actions, after the hero visual. Set `hero.visual` to `null` to show it alone                 |
| `landing-proof`   | Under the facts of the proof strip, or alone in that band under the hero when `proof` is `null`             |
| `landing-steps`   | Beside the steps when `steps.visual` is `null`. Not rendered while the steps have a visual                  |
| `landing-closing` | In the closing band, beside the title and under the action. Set `closing.action` to `null` to show it alone |

```html
<flr-landing [content]="content">
  <app-tool-picker landing-hero />
  <app-contact-form landing-closing class="contact" />
</flr-landing>
```

The closing band is the inverse of the page: its background is `--color-ink` and its text
`--color-paper`. Content projected there should bring its own surface, for example
`background: var(--color-paper); color: var(--color-ink)`.

The projected content sits beside the title when the band can give it at least 400px next to a
360px title column, which is a viewport of about 990px or more, and the two share the width almost
evenly. Narrower than that it goes under the title at full width, so a form never gets a cramped
column. This follows the room in the band, not a per-site setting. With only the action, the button
sits to the right of the title from 900px and under it below, at full width under 480px like the
hero actions. Projected content fills its column:
give it a `max-width` to keep it narrower.

**Accent.** The landing takes its accent from `--color-accent` and needs no setting. To tune it,
declare `--flr-landing-accent` on `flr-landing` or an ancestor:

| Custom property           | Applies to                                                         | Default                       |
| ------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| `--flr-landing-accent`    | Primary actions, step numbers, link underlines and the focus rings | `--color-accent`              |
| `--flr-landing-on-accent` | Label of the primary actions, on the page and on the closing band  | Black or white, from the fill |

```css
flr-landing {
  --flr-landing-accent: color-mix(in srgb, var(--color-accent) 86%, var(--color-ferrlabs-slate));
}
```

The landing adjusts the lightness of that colour where it would not be legible, and leaves it alone
everywhere else:

- The label of a primary action is computed from the fill it sits on: white when white reaches
  4.5:1, black when it does not. The landing does not take it from `--color-on-accent`: a site
  declares that one for its own accent, and the fill of the landing can be another colour (a tuned
  accent, a fill lightened for a dark surface). With no landing accent the result is the same as
  `--color-on-accent` whenever the site picked the colour that reaches 4.5:1.
- Step numbers, link underlines and focus rings are darkened on a light page and lightened on a
  dark one until they reach 3:1.
- A fill that is too dark for a dark surface is lightened. This covers the dark theme and the
  closing band of the light theme, where a slate accent would otherwise disappear.
- On the closing band the fill is lightened or darkened further, as far as needed for the button to
  reach 3:1 against the band, in both themes. The button of the band can therefore differ slightly
  from the one of the hero.

A browser without relative colour syntax (Safari before 18, Firefox before 128) skips these
adjustments: fills and marks are the accent as set, and the label is `--flr-landing-on-accent`, then
`--color-on-accent`, then white.

`--flr-landing-on-accent` forces the label instead. It applies to every fill of the landing, in both
themes, and its contrast is then yours to check.

**Colours for projected content.** `flr-landing` computes the adjusted colours once and projected
content inherits them. Read them instead of deriving your own from the accent, so a link or a focus
ring in a slot matches the ones of the landing. They are outputs: set `--flr-landing-accent` only.

| Custom property              | Value                                                                   |
| ---------------------------- | ----------------------------------------------------------------------- |
| `--flr-landing-mark`         | Link underlines, focus rings and step numbers, at least 3:1 on the page |
| `--flr-landing-fill`         | Background of a primary action on the page                              |
| `--flr-landing-on-fill`      | Text on `--flr-landing-fill`: at least 4.5:1, or the forced label       |
| `--flr-landing-band-fill`    | Background of a primary action placed directly on the closing band      |
| `--flr-landing-band-on-fill` | Text on `--flr-landing-band-fill`: at least 4.5:1, or the forced label  |

```css
.install__link {
  text-decoration-color: var(--flr-landing-mark);
}
.install__link:focus-visible {
  outline: 2px solid var(--flr-landing-mark);
  outline-offset: 3px;
}
```

An `flr-button` in projected content takes `accent="var(--flr-landing-fill)"`, with
`--color-on-accent: var(--flr-landing-on-fill)` declared on an element around it.

**Shape and weight.** Cards use `--radius-card` up to 12px and frames `--radius-modal` up to 16px,
so the Precision preset keeps its square corners. Titles use `--font-display-weight`.

**Tokens.** The landing needs no Tailwind setup in the site. Tailwind leaves a theme token out of a
site's stylesheet when the site does not use it, and it does not read this package. Every token the
landing reads that can be left out this way carries the light value of the foundation as a fallback.

## Sidebar switchers

`flr-app-switcher` and `flr-project-switcher` open a panel from the sidebar. The panels
render in a CDK overlay attached to the body, so they sit above any page content whatever its
`z-index`, and they open beside the rail when it is collapsed.

- Keyboard: in the app switcher, Up, Down, Home, End and typing the first letters of a name
  move focus through the apps. In the project switcher the arrow keys move the highlight from
  the search field and keep it in view, Home and End jump to the first and last item while
  the search is empty, Enter picks the highlighted item. Tab or Shift+Tab out of a switcher
  closes its panel. The overlay is outside the sidebar in the DOM, so Tab on the trigger moves
  into the open panel and Tab past its last control returns to the trigger.
- Both panels stay inside the viewport (8px margin): the list of apps or items scrolls and
  the footer (`switcher-footer` link, `viewAllLabel`, `createLabel`) stays visible, on short
  screens and at 200% zoom.
- App switcher rows are one line: the mark and the name. The plan in `meta` shows only in the
  customize dialog. For a state the user must notice, such as a past due payment, set
  `statusLabel` (and `status: 'warning'`): it shows on the right of the row and is read with
  the app name. Keep it short, two or three words: it is cut before the name is.
- Rows are 32px high, and 44px on a coarse pointer.
- `title` names the panel and the search field for assistive technology. It is not displayed.
- `emptyState` shows when there are no items, `noResultsState` when the search matches
  nothing. Search looks in `label`, `meta` and `searchTerms`.
- On touch devices the search field is not focused on open, so the virtual keyboard stays
  closed until the user taps the field.

```html
<flr-project-switcher
  title="Switch account"
  searchPlaceholder="Search accounts…"
  emptyState="No accounts yet"
  noResultsState="No matching account"
  createLabel="Add account"
  [items]="accounts"
  [current]="account"
  (selectItem)="open($event)"
  (create)="addAccount()"
/>
```

### Reordering the items

Set `reorderable` and every row gets a grip at its trailing edge. `(reorder)` emits the ids of
the movable items in their new order, once per drop. The switcher stays controlled: update
`items` in the handler, save the order, and put the previous `items` back if the save fails.

```html
<flr-project-switcher
  reorderable
  [items]="accounts()"
  [current]="account()"
  (selectItem)="open($event)"
  (reorder)="saveOrder($event)"
/>
```

- Mouse and touch: drag a row by its grip. The grip is the only drag surface, so a click on a
  row still switches and a swipe on a row still scrolls the list. The panel stays open after a
  drop.
- Without dragging: activate the grip (click, tap, Enter or Space) to pick the row up. Arrow
  Up, Arrow Down, Home and End move it, Enter, Space or the grip again drops it, Escape or
  the Cancel button puts it back. A click or tap on another row places the picked row there.
  Escape closes the panel only when nothing is picked up.
- An item with `pinned: true` has no grip, keeps its place and is left out of the emitted ids.
- Grips are hidden while the search field has text and when fewer than two items can move.
- Toasts of `flr-toast-container` show above the open panel, and their buttons (Undo, Try
  again, Dismiss) do not close it. When the host puts the previous `items` back while the
  panel is open, focus returns to the grip of the row that had moved.
- Each step is announced in a polite live region. Pass `reorderLabels` to translate the copy,
  starting from `DEFAULT_REORDER_LABELS`. `{label}`, `{position}` and `{total}` are replaced by
  the switcher.

```ts
readonly reorderLabels: ProjectSwitcherReorderLabels = {
  ...DEFAULT_REORDER_LABELS,
  grip: $localize`Reorder {label}`,
  cancel: $localize`Cancel`,
};
```

## Splitter

Resizable panes with a draggable, keyboard accessible handle between each pair.

```ts
import { SplitterComponent, SplitterPaneComponent } from '@ferrlabs/ui-ng';

@Component({
  imports: [SplitterComponent, SplitterPaneComponent],
  template: `
    <flr-splitter storageKey="editor" [stackBelow]="640" (resizeEnd)="onResize($event)">
      <flr-splitter-pane label="Sidebar" defaultSize="30%" minSize="160" maxSize="50%" collapsible>
        ...
      </flr-splitter-pane>
      <flr-splitter-pane label="Content" minSize="240">...</flr-splitter-pane>
    </flr-splitter>
  `,
})
export class Demo {}
```

`flr-splitter` inputs: `orientation` (`'horizontal'` panes side by side, the default, or `'vertical'`
panes stacked), `stacked` (force the stacked layout), `stackBelow` (width in px under which a
horizontal splitter stacks and drops its handles), `storageKey` (persist sizes and collapsed state in
`localStorage` under `flr-splitter:<key>`), `keyboardStep` (px per arrow press, Shift is 5x, default
10). Output: `resizeEnd` with `{ sizes, ratios, collapsed }`, emitted when a drag ends and after each
keyboard resize, collapse or reset.

Screen reader text is overridable, English by default: `resetAnnouncement` (string, said after a
reset), `sizeAnnouncement` (`(label, percent, collapsed) => string`), `paneLabel`
(`(position) => string`, the fallback for panes without a `label`, 1-based) and `resizeLabel`
(`(paneLabel) => string`, the handle's `aria-label`).

`flr-splitter-pane` inputs: `defaultSize`, `minSize`, `maxSize` (px number or `'30%'`), `collapsible`,
`label` (used in the handle label and the announcements), `handleLabel` (replaces the handle's
`aria-label` for this pane), and `[(collapsed)]`. Panes without a
`defaultSize` share the remaining space.

The splitter fills its parent (`width` and `height` 100%), so give the parent a definite size, in
particular for `orientation="vertical"`. Sizes are kept as ratios of the container, so they follow
window resizes; min and max still apply. A px `defaultSize` stays in px until the first resize.

Interaction: drag with mouse, touch or pen; arrow keys resize (Shift for bigger steps), Home and End
jump to min and max, Enter collapses or expands a collapsible neighbour, double-click resets sizes
and expands collapsed panes. The handle is a native `<input type="range">` (role `slider`) whose
value, `min` and `max` are the pane size and its bounds in percent of the container, with
`aria-controls` pointing at the pane before it and a 24px hit area. Assistive technology can set the
value directly. `aria-orientation` is the axis the handle moves along, the same as `orientation`.
The new size is announced through the CDK `LiveAnnouncer` (polite). Right-to-left
direction is read from CSS `direction`. Stored sizes are restored once per `storageKey`, so adding
or removing a pane later keeps the live layout. A drag is cancelled if its handle goes away
(for example when the splitter crosses `stackBelow`).

## List detail

`flr-list-detail` is a list with a detail panel beside it, built on `flr-splitter`. The list takes the
full width until an item is selected; the panel then slides in, can be expanded over the list and
closed. The selection stays in the consumer: bind `open` to "something is selected" and clear the
selection on `closed`, whether it lives in a signal or in the URL.

```ts
import {
  ListDetailComponent,
  ListDetailHeaderDirective,
  ListDetailPanelDirective,
  ListDetailPlaceholderDirective,
} from '@ferrlabs/ui-ng';

@Component({
  imports: [
    ListDetailComponent,
    ListDetailHeaderDirective,
    ListDetailPanelDirective,
    ListDetailPlaceholderDirective,
  ],
  template: `
    <flr-list-detail
      storageKey="secrets"
      listLabel="Secrets"
      detailLabel="Secret"
      [open]="selected() !== null"
      (closed)="selected.set(null)"
    >
      @for (secret of secrets(); track secret.name) {
        <button
          type="button"
          [attr.aria-current]="secret === selected() ? 'true' : null"
          (click)="selected.set(secret)"
        >
          {{ secret.name }}
        </button>
      }
      <ng-template flrListDetailHeader>{{ selected()?.name }}</ng-template>
      <ng-template flrListDetailPanel>
        <app-secret-detail [secret]="selected()!" />
      </ng-template>
      <ng-template flrListDetailPlaceholder>
        <app-secrets-overview />
      </ng-template>
    </flr-list-detail>
  `,
})
export class Demo {}
```

Slots: the default content is the list. `ng-template[flrListDetailPanel]` is the panel body, rendered
only while `open`. `ng-template[flrListDetailHeader]` is optional text or links at the start of the
panel header. `ng-template[flrListDetailPlaceholder]` is optional: without it nothing is shown
beside the list while nothing is selected, with it the second pane stays and shows that content.
Use it for content that is useful on its own (totals, an overview), not for a "select an item"
hint. For a routed detail, put the `<router-outlet />` in the panel template, derive `open` from the
URL and navigate back to the list on `closed`.

Inputs: `open`, `[(expanded)]` (the panel covers the list; reset when the panel closes),
`storageKey` (persists the list width, see the splitter), `stackBelow` (container width in px under
which the detail replaces the list, default 720), `listSize` (default `'40%'`), `listMinSize`
(default 280), `detailMinSize` (default 360), and the labels, English by default: `listLabel`,
`detailLabel` (the panel region and the resize handle), `closeLabel`, `backLabel`, `expandLabel`,
`restoreLabel`. Output: `closed`, a request to clear the selection, emitted by the close button, the
back button and Escape. `narrow()` is a readable signal and the host carries
`flr-list-detail--narrow` under `stackBelow`.

Behaviour: the panel enters in 180ms and leaves in 140ms (opacity and transform, a plain fade under
`prefers-reduced-motion`); moving from one item to another does not replay it, and the panel keeps
its last content while it leaves. Expand and restore slide the panel over the list and back off it
in 240ms (transform only, a 120ms fade under `prefers-reduced-motion`), without blocking input.
Escape restores an expanded panel, then closes it; it is ignored
while typing in a field, when another handler already consumed it, and when focus is outside the
component. On close, focus returns to the list row marked `aria-current` or `aria-selected`, or to
the row last used. Under `stackBelow` the panel replaces the list, the header shows a back button
instead of expand and close, and the placeholder is not shown.

The component fills its parent like the splitter, so give the parent a definite size. Under
`stackBelow` it takes its natural height instead and scrolls with the page, like a stacked splitter,
so sticky elements in the list or the panel stick to the page scroller. To keep a fixed height there,
set `height: 100%` and `overflow: auto` on `.flr-list-detail--narrow`.

## Segmented

`flr-segmented` is a radio group drawn as a pill of options: `options` (`{ value, label, icon? }[]`),
`[(value)]`, `iconOnly`, and `aria-label` / `aria-labelledby` / `aria-describedby`.

The selected option fills its whole segment: flush with the top and bottom of the track, square
against its neighbours, and following the track's corners (`--radius-card`, `--corner-shape`) on the
first and last option. Idle neighbours are separated by a short `--color-rule` hairline.

The selected option is filled with `--color-accent`, so each app gets its own accent with no
override: an accent thumb with an accent border, and a label that turns black or white depending on
the accent's lightness, which keeps it above 4.5:1 on every product
accent. When the accent is too close to the track to be seen (the slate accent on a dark theme, a
near-white accent on a light one), the thumb border shifts towards `--color-ink`. A theme that
remaps `--color-accent`, `--color-app-bg-2`, `--color-ink`, `--color-ink-3` or `--color-rule` on the
`flr-segmented` host is followed automatically.

To set the selection by hand, declare any of these on `flr-segmented` or an ancestor:

| Custom property           | Applies to              | Default                                                         |
| ------------------------- | ----------------------- | --------------------------------------------------------------- |
| `--flr-seg-selected-bg`   | Thumb background        | `--color-accent`                                                |
| `--flr-seg-selected-rule` | Thumb border            | The thumb background                                            |
| `--flr-seg-selected-ink`  | Selected label and icon | `--color-on-accent`, else black or white from the thumb's light |

The focus ring is drawn inside the selected option in the label colour, so it stays visible on the
accent.

Hover on the other options keeps using `--color-ink`, and idle options `--color-ink-3`. Before the
thumb is placed (prerendered HTML that has not hydrated yet) the selected option carries the same
fill and border itself. In `forced-colors` mode the selection uses `Highlight` and `HighlightText`.

`--flr-seg-size` (option height, and width when `iconOnly`, default 40px) and `--flr-seg-pad` (track
padding, a length with its unit, default 0px) resize the control, which is `--flr-seg-size` plus
twice `--flr-seg-pad` tall. A non-zero `--flr-seg-pad` brings back the inset look: the thumb floats
inside the track with `--radius-control` corners and the hairlines go away. Inside a `flr-menu`, set `inMenu`: the group becomes
`role="group"` with `role="menuitemradio"` options, and Up and Down are left to the menu.

## Stat

`flr-stat` shows one figure: `label`, `value`, and an optional `delta` (`+12%`) with `deltaType`
(`up`, `down`, `flat`) driving its icon and colour. Set `deltaLabel` to say what the delta compares
to (`vs last month`), it renders after the delta in the caption colour. Value and delta use tabular
lining figures, so stacked stats line up.

```html
<flr-stat
  label="Runs this month"
  value="1,284"
  delta="+12%"
  deltaType="up"
  deltaLabel="vs last month"
/>
```

## User menu and theme

`flr-user-menu` takes `name`, `email`, `avatarSrc`, `accent`, `showName` and `items`
(`{ id?, label, href?, icon?, shortcut?, danger?, separatorAbove? }[]`), and emits `select`. `icon` is
SVG markup from `@ferrlabs/ui-foundation/icons` (any other string is shown as text) and `shortcut` is
a keyboard hint shown on the right. Items with `danger` are grouped at the bottom.

The panel always has a Theme row (System, Light, Dark) wired to `ThemeService`, so an app needs no
code for it. Pass `locales` (`{ code, label }[]`) and `locale` to get a Language row; it opens the
list in place and emits `localeChange` with the chosen code. The app applies the locale itself.
`labels` translates the built-in copy (`theme`, `system`, `light`, `dark`, `language`).

`ThemeService` (root) holds the preference as a signal (`preference()`, `resolved()`,
`setPreference()`), stores it in `localStorage` under `flr-theme`, sets `data-theme="dark"` on
`<html>` for dark and removes the attribute for light, and follows `prefers-color-scheme` while the
preference is `system`. It runs once something injects it, so every app must call `provideTheme()`
in its application config. Without it the stored theme is only applied when `flr-user-menu` first
renders, and routes outside the authenticated layout (login, callback, onboarding, public pages)
load light and flip to dark mid-session.

```ts
import { provideTheme } from '@ferrlabs/ui-ng';

export const appConfig: ApplicationConfig = {
  providers: [provideTheme()],
};
```

To avoid a light frame before Angular bootstraps, paste this into the `<head>` of `index.html`,
before the stylesheets. It reads `localStorage['flr-theme']` and `prefers-color-scheme` and sets
`data-theme="dark"` on `<html>`, with the same resolution as `ThemeService`. It is exported as
`THEME_PREPAINT_SCRIPT` (generated from the same storage key and rule as the service), and a test
checks it against `ThemeService`. Under a strict CSP, allow it with a hash or nonce.

<!-- prettier-ignore -->
```html
<script>(function(){var s=null,d=false;try{s=localStorage.getItem("flr-theme")}catch(e){}try{d=matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}var p=["system","light","dark"].indexOf(s)<0?"system":s;if(p==="dark"||(p==="system"&&d))document.documentElement.setAttribute("data-theme","dark")})()</script>
```

To add a row of your own to a `flr-menu`, provide `MENU_FOCUSABLE` (`focus()`, `disabled()`) on it so
the arrow keys reach it. `flr-menu-item` takes `keepOpen` (the click does not close the menu) and
`checked` (renders a `menuitemradio`).

## Secret field

A read-only secret, masked until the user asks for it. The value is not in the DOM while
masked. Show reveals it and masks it again after `revealSeconds` (30 by default, `0` keeps it
shown), Copy copies it without revealing it. Both buttons are named after `aria-label`.

The value is masked as soon as the tab is hidden or the page is put away, whatever
`revealSeconds` says. Switching to another window does not mask it, so it can be pasted
elsewhere. The countdown follows the clock, not timer ticks, and it is held while the value
has focus so it cannot disappear mid-read or mid-selection; it starts over when focus leaves.

```html
<flr-field label="Webhook secret">
  <flr-secret-field ariaLabel="Webhook secret" [value]="secret()" [revealSeconds]="30" />
</flr-field>
```

To fetch the secret only when it is asked for, leave `value` at `null`. The first Show or
Copy emits `valueRequest` and the field waits until `value` is set. Set `error` when the
fetch fails, and clear it on the next `valueRequest`. `revealedChange` emits `false` when the
value is masked again, which is the moment to drop it:

```html
<flr-secret-field
  ariaLabel="Webhook secret"
  [value]="secret()"
  [error]="loadError()"
  (valueRequest)="loadSecret()"
  (revealedChange)="$event || secret.set(null)"
/>
```

Copy never puts the value on screen, even when it fails. It goes through the CDK
`Clipboard`, so it also works on plain http and in iframes. A copy fails when the browser
refuses it, or when it comes too late: a copy that follows a fetch runs after the click, and
some browsers refuse it. The
field then stays masked and asks the user to show the value, select it and copy it by hand.
The message goes away when the value is shown or hidden.

The field is as tall as `--control-height`, and 44px on a coarse pointer.

Every string is replaceable through `labels` (`SecretFieldLabels`). A label left out or set
to `undefined` keeps its default.

## Copy field

A read-only value that is not a secret (a URL, an identifier, a command), in the same box as
`flr-secret-field`, with a Copy button named after `aria-label`. The value is selected on
focus and fades at the edge when it does not fit. `copied` emits after each successful copy.

```html
<flr-field label="Webhook URL">
  <flr-copy-field aria-label="Webhook URL" [value]="url()" />
</flr-field>
```

When the browser refuses the copy, the field asks the user to select the value and copy it by
hand; the message goes away on the next successful copy. Copy is disabled while `value` is empty.

Every string is replaceable through `labels` (`CopyFieldLabels`). A label left out or set to
`undefined` keeps its default.

## Quiet fields

`flr-input` and `flr-combobox` take `variant`: `'outlined'` (default) or `'quiet'`. A quiet
field reads as plain text at rest, with no border and no surface, and shows a tint on hover.
Use it where the label already says the value can be edited, such as a property panel.

```html
<flr-field label="Estimate" #estimate="flrField">
  <flr-input variant="quiet" placeholder="Points" [id]="estimate.fieldId" [formControl]="points" />
</flr-field>
<flr-field label="Assignee" [group]="true">
  <flr-combobox
    variant="quiet"
    ariaLabel="Assignee"
    placeholder="No assignee"
    [options]="members()"
  />
</flr-field>
```

- Focus and `invalid` look the same as on the outlined variant. Disabled dims the value and
  takes no tint.
- An open quiet combobox keeps the tint in place of the accent border and ring. Its panel
  stays opaque.
- On devices that cannot hover, the tint shows at rest so the field stays recognisable.
- The tint is `--color-control-tint`, and the corners follow `--radius-card` so a quiet input
  lines up with a quiet combobox and with menu triggers.
- Give an empty quiet field a `placeholder`: without one there is nothing to see until hover.
- The value keeps the control padding, so it sits 12px in from the label above it. To line
  the two up, pull the field back in your own layout (`margin-inline-start: -12px`); the
  components do not do it for you.

## Combobox: roles

The trigger is a native `button` (`aria-haspopup="grid"`) named after `ariaLabel` and the current
value. The panel follows the ARIA combobox with grid popup pattern: the search input has the
`combobox` role and drives `aria-activedescendant` over a one column `<table role="grid">`, where
each option is a `gridcell` with `aria-selected`. In tests, query `button`, `grid` and `gridcell`;
`flr-multi-select` in `dropdown` mode keeps `listbox` and `option`.

## Combobox: unavailable options and paging

An option with `disabled: true` stays in the list and reachable with the arrow keys, so its
`disabledReason` is read out, but a click or Enter does not select it:

```ts
const options: ComboboxOption[] = [
  { value: 'api', label: 'Backend API', disabled: true, disabledReason: 'Linked to Mobile' },
  { value: 'web', label: 'Web app' },
];
```

For a server-searched list (`[localFilter]="false"`), set `hasMore` while pages remain.
`loadMore` emits once per page when the list is scrolled near its end, when the down arrow
is pressed on the last option, or on the "Load more" button. Append the new page to `options`
and set `loadingMore` meanwhile. `error` shows a message with a `retry` action in place of
the empty text or the "Load more" button. Screen readers hear "Loading more…", then
`loadedText(count)` ("20 results loaded.") and `noMoreText` once `hasMore` turns false.

When a search starts, set `loading` and leave `options` as they are until the results arrive:
the previous rows stay in place, dimmed, and the panel keeps its height. If `options` is
emptied anyway, the combobox keeps showing the last rows until the load ends, but they cannot
be picked.

```html
<flr-combobox
  [options]="projects()"
  [localFilter]="false"
  [loading]="loading()"
  [hasMore]="hasMore()"
  [loadingMore]="loadingMore()"
  [error]="loadError()"
  (searchChange)="search($event)"
  (loadMore)="nextPage()"
  (retry)="reload()"
/>
```

## Multi-select: server search, paging and unavailable options

`flr-multi-select` takes the same contract as the combobox, in both `list` and `dropdown` mode.
With `[localFilter]="false"` the typed query is not filtered locally: `searchChange` emits it
(debounced), and `hasMore`, `loadingMore`, `loadMore`, `error` and `retry` behave as described
above. An option with `disabled: true` cannot be toggled and shows its `disabledReason`.

The value is a list of ids and does not depend on the options on screen: a search that replaces
`options` keeps what was ticked, and the trigger keeps the label of a selected option it has
already shown. "Clear" empties the whole selection, including ids that are not listed.

```html
<flr-multi-select
  mode="dropdown"
  label="SonarQube projects"
  [options]="projects()"
  [localFilter]="false"
  [loading]="loading()"
  [hasMore]="hasMore()"
  [loadingMore]="loadingMore()"
  [error]="loadError()"
  [(ngModel)]="picked"
  (searchChange)="search($event)"
  (loadMore)="nextPage()"
  (retry)="reload()"
/>
```

## Versioned docs (`@ferrlabs/ui-ng/docs`)

Brand-agnostic versioned-documentation layout, shared across product sites.
`DocsLayoutComponent` renders the docs grid only (sidebar + version switcher,
scrollable main with prev/next pager, on-this-page TOC) and projects rendered
markdown into a `.ferr-prose` article via `<ng-content>`. It is shell-free — wrap
it in your own product shell. The nav, versions, language, and URL segment are
inputs, so the content stays in the consumer; only the structure ships here.

```ts
import { DocsLayoutComponent, DocSection, DocVersion } from '@ferrlabs/ui-ng/docs';

const NAV: readonly DocSection[] = [
  { label: 'Getting started', items: [{ label: 'Introduction', slug: 'introduction' }] },
];
const VERSIONS: readonly DocVersion[] = [{ slug: 'current', label: 'v5' }];

@Component({
  imports: [DocsLayoutComponent],
  template: `
    <flr-docs-layout [nav]="nav" [versions]="versions" slug="introduction" lang="en">
      <!-- rendered markdown -->
    </flr-docs-layout>
  `,
})
export class DocsPage {
  protected readonly nav = NAV;
  protected readonly versions = VERSIONS;
}
```

The layout renders no `<main>` landmark of its own: wrap it in `flr-site-shell`,
or in your page's `<main>`.

Import the markdown-content stylesheet once (it styles `.ferr-prose`,
`.ferr-aside`, `.ferr-card`, `.ferr-tabs` — all CSS-var driven):

```css
@import '@ferrlabs/ui-ng/docs/styles.css';
```

## Markdown and code (`@ferrlabs/ui-ng/markdown`)

Syntax-highlighted code and sanitized GFM rendering, in a secondary entry point so
the main entry stays free of these dependencies. Install the optional peers only if
you import it:

```sh
pnpm add marked marked-highlight prismjs
```

```ts
import {
  CodeComponent,
  MarkdownComponent,
  MarkdownEditorComponent,
} from '@ferrlabs/ui-ng/markdown';
```

```html
<flr-code [code]="snippet" language="rust" /> <flr-markdown [source]="report" />
```

- `flr-code`: inputs `code` (required) and `language`. Unknown or missing languages
  render as escaped plain text. The header shows the language and a copy button.
  Optional inputs: `maxLines` (collapses above N lines with a "Show N more lines"
  button; copy always gives the full text), `wrap` and `wrapToggle` (wrap long
  lines, per block; ignored while `lineNumbers` is on, which hides the Wrap button),
  `lineNumbers` (non selectable gutter, at least 3ch wide), `name` (accessible name of
  the scroll region, for example "Bash output, step 3"; the body is a focusable region
  only while it overflows), `labels.copyFailed` ("Copy failed", shown and announced when
  the clipboard is unavailable or rejects), `labels.copyOutput` and `labels.empty` (an
  empty output block shows "No output" and disables Copy). One trailing newline is not
  counted as a line, `format="ansi"` (SGR colors, bold and dim become token
  classes; every other escape sequence is stripped), `variant="output"` (muted
  header, no language label) and `maxHeight` (vertical scroll that follows the
  end while the reader is at the bottom).
- `flr-markdown`: input `source`. Renders GFM (tables, task lists, strikethrough),
  highlights fenced code, and passes the result through Angular's `[innerHTML]`
  sanitizer, so scripts and event handlers in the source are stripped. Links get
  `rel="noopener noreferrer"`.
- `flr-markdown-editor`: `ControlValueAccessor` (`ngModel` / reactive forms) with a
  markdown string value. Inputs `placeholder`, `rows` (default 8), `minHeight`, `labels` (partial
  `MarkdownEditorLabels` merged over the English defaults: toolbar buttons with their
  shortcut hints, tab names, `editorMode`, `formatting`, `nothingToPreview`) and
  `aria-label`; disabled comes from the form control. Write / Preview tabs, a
  formatting toolbar (bold, italic, strikethrough, heading cycling H1 to H3, inline
  code, code block, link, bullet, numbered and task lists, quote) and Ctrl/Cmd+B,
  I, K shortcuts. Preview renders through `flr-markdown`.
- Languages: javascript, typescript, json, bash, rust, python, yaml, toml, sql,
  diff, markdown, css, markup (html/xml), go, docker. Common aliases (`ts`, `sh`,
  `yml`, `rs`, `html`, ...) resolve.
- Theming: `--color-code-*` tokens from `@ferrlabs/ui-foundation` (bg, fg, comment,
  keyword, string, number, function, operator, punctuation, property, inserted,
  deleted), with light and dark values. No stylesheet import is needed; styles ship
  with the components (`ViewEncapsulation.None`, scoped by the `.flr-code` and
  `.flr-markdown` host classes so the rendered HTML can be styled).

## Language switch without a page load (`@ferrlabs/ui-ng/site-locale`)

For a prerendered Analog site translated with `$localize`. It lives in a secondary entry point so
`@angular/router`, `@angular/localize` and `@analogjs/router` stay optional peers of the package.

```ts
import { provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { siteLocaleRoutes } from '@ferrlabs/ui-ng/site-locale';

provideFileRouter(
  withExtraRoutes(
    siteLocaleRoutes({
      chrome: siteChrome,
      translations: { fr: () => import('../i18n/fr.json').then((file) => file.default) },
      children: pageRoutes,
    }),
  ),
);
```

`siteLocaleRoutes` returns one route tree per locale: `fr` for each key of `translations`, then the
English tree at the root, which has no catalogue. Each tree provides `LOCALE_ID`, Analog's
`LOCALE`, the `chrome` config, `SITE_LOCALE_NAVIGATE` and `SITE_LOCALE_ROUTED`, so drop the root
`provideSiteChrome` and the startup `loadTranslations`. `chrome` takes the same value as
`provideSiteChrome`. Pass a function when it calls `$localize`, so it runs again for each locale.

`chrome` is optional. A site with its own navbar and footer leaves it out: the trees then do not
provide `SITE_CHROME`, and its `flr-site-locale-picker` and `a[flrSiteLocaleLink]` links still
switch through the router.

```ts
siteLocaleRoutes({
  translations: { fr: () => import('../i18n/fr.json').then((file) => file.default) },
  children: pageRoutes,
});
```

```mermaid
sequenceDiagram
  participant Link as Language link
  participant Router
  participant Guard as Locale guard
  participant Page
  Link->>Router: navigateByUrl('/fr/pricing')
  Router->>Guard: canActivate (French tree)
  Guard->>Guard: load fr catalogue, then swap it in
  alt navigation ends
    Router->>Page: destroy the English page, create the French one
    Guard->>Page: html lang, og:locale, focus, announcement
  else navigation is cancelled or fails
    Guard->>Guard: put the previous catalogue back
  end
```

- `/` and `/fr` are different routes, so the router destroys the page and creates it again. Every
  `$localize` call in a class field, a constructor or a function runs again with the new catalogue.
  What the visitor typed in a form and the panels they opened are lost, as with a page load.
- Template `i18n` attributes are not translated again: Angular resolves them once per component.
  Keep the translated text of these sites in `$localize` calls.
- Inside a locale the tree is reused, so the catalogue is loaded once.
- After the switch `<html lang>` and `og:locale` follow the locale, and the new language is
  announced to screen readers, out of view, with no CDK stylesheet to import. When the switch came
  from a link or from code, the new page starts at the top, as after a page load, and focus moves
  to its language picker, or to the menu button when the picker is hidden. The back and forward
  buttons leave focus and the scroll position alone.
- When the catalogue cannot be loaded, the navigation fails, the page stays as it is and the
  language link falls back to a page load.
- When it cannot be loaded on a direct load of a translated page, the server-rendered page is kept
  at its address: the first navigation stays pending, so the page is not hydrated and its links
  load pages. The error goes to the `ErrorHandler`. This applies when `<html lang>` of the served
  document is the locale of the route, which prerendering with this entry sets.
- Translations are global to the JavaScript context. Render one page at a time when prerendering.

The site serves its pages with a trailing slash, and the router does not match one. Keep it in the
address bar with Angular's strategy, at the root:

```ts
import { LocationStrategy, TrailingSlashPathLocationStrategy } from '@angular/common';

{ provide: LocationStrategy, useClass: TrailingSlashPathLocationStrategy }
```

## Deprecated

These still work and render as before. They are removed in the next major:

| API                                           | Use instead                                       |
| --------------------------------------------- | ------------------------------------------------- |
| `flr-page-header` input `eyebrow`             | Nothing: the title and breadcrumbs carry it       |
| `flr-comparison-table` input `eyebrow`        | Nothing: `heading` carries it                     |
| `flr-site-card` slot `[site-card-eyebrow]`    | Nothing: `label` and `[site-card-meta]` carry it  |
| `flr-project-switcher` input `triggerEyebrow` | Nothing: the current item label and meta carry it |

In dev mode each one logs a single `console.warn` the first time it is used. Production builds stay
silent. The slot warning covers content present when the card first renders, not content projected
later.

## Screen reader announcements

The toast, the copy and secret fields, the splitter and the language switch announce through the
CDK `LiveAnnouncer`. Its live region is hidden from view by the `.cdk-visually-hidden` class, and
the components load that rule themselves: an app does not have to import a CDK stylesheet. For an
announcement of your own, get the announcer the same way:

```ts
import { injectLiveAnnouncer } from '@ferrlabs/ui-ng';

export class SaveButton {
  private readonly liveAnnouncer = injectLiveAnnouncer();

  protected saved(): void {
    void this.liveAnnouncer.announce('Changes saved', 'polite');
  }
}
```

Call it in an injection context. Injecting `LiveAnnouncer` directly leaves the announcement visible
at the bottom of the page unless the app imports `@angular/cdk/a11y-prebuilt.css`.

## Conventions

- **Standalone** components, no NgModules.
- **Signal inputs** (`input()`) and **signal outputs** (`output()`).
- `ChangeDetectionStrategy.OnPush` everywhere (the app runs **zoneless**).
- Selectors are prefixed `flr-`.
- Build: `pnpm --filter @ferrlabs/ui-ng build` (ng-packagr → Angular Package Format).

## License

Licensed under either of [Apache-2.0](LICENSE-APACHE) or [MIT](LICENSE-MIT), at your option.
