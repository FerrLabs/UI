# Changelog

All notable changes to `ui-ng` will be documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [2.12.1] - 2027-01-02

### Bug Fixes

- fix(ui-ng): hide screen reader announcements without a CDK stylesheet (#1139)

## [2.12.0] - 2027-01-02

### Features

- feat(ui-ng): let a landing page leave out the proof strip (#1137)

## [2.11.0] - 2027-01-02

### Features

- feat(ui-ng): make chrome optional in siteLocaleRoutes and export the language link directive (#1136)

## [2.10.1] - 2027-01-01

### Bug Fixes

- fix(ui-ng): start the page at the top after a language switch from a link (#1130)
- fix(ui-ng): stop the locale banner suggesting a language on the page the visitor chose (#1131)
- fix(ui-ng): keep the server-rendered page when its catalogue fails on a direct load (#1129)

## [2.10.0] - 2027-01-01

### Features

- feat(ui-ng): add a site-locale entry that switches language without a page load (#1125)

## [2.9.0] - 2027-01-01

### Features

- feat(ui-ng): let a site route the language switch without a page load (#1123)

## [2.8.4] - 2026-12-31

### Bug Fixes

- fix(ui-ng): animate the list detail expand and restore (#1120)

## [2.8.3] - 2026-12-30

### Bug Fixes

- fix(ui-ng): drop the redundant list role from the landing lists (#1113)

## [2.8.2] - 2026-12-30

### Bug Fixes

- fix(ui-ng): show the shell topbar border only once the content is scrolled (#1111)

## [2.8.1] - 2026-12-30

### Bug Fixes

- fix(ui-ng): let the page scroll a narrow list detail (#1109)

## [2.8.0] - 2026-12-30

### Features

- feat(ui-ng): add list detail component (#1108)

## [2.7.1] - 2026-12-30

### Bug Fixes

- fix(ui-ng): rebuild combobox popup on Sonar-accepted structure (#1078)

## [2.7.0] - 2026-12-30

### Features

- feat(ui-ng): animate the landing FAQ open and close (#1107)

## [2.6.1] - 2026-12-30

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.20.1 (#1106)

## [2.6.0] - 2026-12-29

### Features

- feat(ui-ng): add flr-landing for the product homepages (#1100)

## [2.5.0] - 2026-12-28

### Features

- feat(ui-ng): tighten the sidebar and the app switcher (#1082)

### Bug Fixes

- fix(ui-ng): rebuild splitter handle on a native range input (#1079)

## [2.4.0] - 2026-12-26

### Features

- feat(ui-ng): site header parity with the product site headers (#1070)

## [2.3.1] - 2026-12-26

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.19.0 (#1054)

## [2.3.0] - 2026-12-26

### Features

- feat(ui-ng): icon-only GitHub link and language trigger, white text on accent buttons (#1069)

## [2.2.0] - 2026-12-16

### Features

- feat(ui-ng): add a quiet appearance to flr-input and flr-combobox (#1052)

## [2.1.2] - 2026-12-12

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.18.0 (#1043)

## [2.1.1] - 2026-12-12

### Bug Fixes

- fix(ui-ng): keep toasts above the project-switcher panel and focus on the grip after a rollback (#1041)

## [2.1.0] - 2026-12-12

### Features

- feat(ui-ng): reorder items in project-switcher (#1039)

### Refactoring

- refactor(ui-ng): split project-switcher into ts, html and css (#1038)

## [2.0.1] - 2026-12-12

### Bug Fixes

- fix(ui-ng): use native dialog, section, fieldset and labelled label (#1035)

## [2.0.0] - 2026-12-11

### Breaking Changes

- feat(ui-ng)!: drop aria-label and id aliases on secret-field and combobox inputs (#1034)

## [1.77.1] - 2026-12-11

### Bug Fixes

- fix(ui-ng): use native output for status regions and presentation role (#1033)
- fix(sonar): clear new-code smells in telemetry, markdown and theme (#1032)

## [1.77.0] - 2026-12-11

### Features

- feat(ui-ng): list Teams and Admin in the app switcher (#1030)

## [1.76.3] - 2026-12-09

### Bug Fixes

- fix(ui-ng): drop the nested main landmark from the docs layout (#1023)

## [1.76.2] - 2026-12-09

### Bug Fixes

- fix(ui-ng): render the sidebar switcher panels in a CDK overlay (UI-337) (#1020)
- fix(ui-ng): enlarge sidebar item target and drop uppercase kickers in app switcher (#1019)

## [1.76.1] - 2026-12-09

### Bug Fixes

- fix(ui-ng): keep sidebar switchers above content, scrollable and closed on focus loss (#1017)

## [1.76.0] - 2026-12-09

### Features

- feat(ui-ng): add flr-copy-field for read-only values with a copy button (#1014)

## [1.75.0] - 2026-12-09

### Features

- feat(ui-ng): add server search, paging and unavailable options to multi-select (#1015)

## [1.74.3] - 2026-12-08

### Bug Fixes

- fix(ui-ng): render sidebar icons at 20px (#1010)

## [1.74.2] - 2026-12-08

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.17.0 (#1009)

## [1.74.1] - 2026-12-08

### Bug Fixes

- fix(ui-ng): drop locale picker trigger border (#1008)

## [1.74.0] - 2026-12-08

### Features

- feat(ui-ng): let app rail items show accounts, badges and status (#1006)

## [1.73.5] - 2026-12-06

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.16.1 (#997)

## [1.73.4] - 2026-12-05

### Bug Fixes

- fix(ui-ng): slow down spinners and icon hover animations (#996)

## [1.73.3] - 2026-12-05

### Bug Fixes

- fix(ui-ng): let status bars shrink to fit narrow cards (#981)

## [1.73.2] - 2026-12-01

### Bug Fixes

- fix(ui-ng): keep the secret hidden when a copy fails (#964)

## [1.73.1] - 2026-12-01

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.16.0 (#956)
- fix(ui-ng): render flrIconMarkup on the server (#955)

## [1.73.0] - 2026-12-01

### Features

- feat(ui-ng): fill the segmented track with the selected thumb (#953)

## [1.72.0] - 2026-12-01

### Features

- feat: keep uppercase labels for section markers only (#934)
- feat(ui-ng): deprecate the eyebrow inputs and slot (#933)
- feat(foundation): add overlay and modal shadow tokens (#928)
- feat(ui-ng): add a delta label and tabular figures to stat (#924)

### Bug Fixes

- fix(foundation): set the display weight per style preset (#932)
- fix(ui-ng): show bar chart axis labels in full (#931)
- fix(ui-ng): snap one-off sizes, spacing and icon strokes to the scale (#929)
- fix: drop the hover lift from buttons, rail tiles and docs cards (#927)
- fix(ui-ng): calm the app switch overlay and copy icon motion (#926)
- fix(ui-ng): make the site navbar opaque and square its controls (#925)
- fix(ui-ng): replace text glyphs with foundation icons (#923)
- fix(ui-ng): use foundation tokens in option lists and bar chart (#922)

## [1.71.2] - 2026-12-01

### Bug Fixes

- fix(ui-ng): address the UX review of the secret field and paged combobox (#941)

## [1.71.1] - 2026-12-01

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.15.0 (#937)

## [1.71.0] - 2026-12-01

### Features

- feat(foundation): move the dark theme to neutral graphite (#902)

## [1.70.0] - 2026-12-01

### Features

- feat(ui-ng): add secret field, disabled combobox options and combobox paging (#900)

## [1.69.0] - 2026-12-01

### Features

- feat(ui-ng): add provideTheme and a pre-paint theme script (#893)

## [1.68.5] - 2026-12-01

### Bug Fixes

- fix(ui-ng): render icon svg without bypassing Angular sanitization (#889)

## [1.68.4] - 2026-11-29

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.14.1 (#883)

## [1.68.3] - 2026-11-29

### Bug Fixes

- fix(foundation): flip fg and bg tokens with the dark theme (#881)
- fix(ui-ng): make the shell main a containing block for absolute descendants (#880)

## [1.68.2] - 2026-11-29

### Bug Fixes

- fix(ui-ng): address flr-code UX audit findings (#870)

## [1.68.1] - 2026-11-29

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.14.0 (#874)

## [1.68.0] - 2026-11-29

### Features

- feat(ui-ng): add collapse, wrap, line numbers and ANSI output to flr-code (#869)

## [1.67.0] - 2026-11-29

### Features

- feat(ui-ng): add theme, language and SVG icons to the user menu (#867)

## [1.66.3] - 2026-11-28

### Bug Fixes

- fix: resolve SonarQube violations (#857)

## [1.66.2] - 2026-11-28

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.13.0 (#855)

## [1.66.1] - 2026-11-28

### Bug Fixes

- fix(ui-ng): use the on-accent colour and more padding on the selected segmented option (#853)

## [1.66.0] - 2026-11-27

### Features

- feat(ui-ng): fill the selected segmented option with the accent (#850)

## [1.65.0] - 2026-11-27

### Features

- feat(ui-ng): add toast actions, a mobile ready drawer and reduced motion rules (#849)

## [1.64.2] - 2026-11-27

### Bug Fixes

- fix(ui-ng): resolve Sonar code smells in splitter, access picker and markdown edit (#848)

## [1.64.1] - 2026-11-27

### Bug Fixes

- fix(ui-ng): open the shell sidebar as a drawer on narrow viewports (#844)

## [1.64.0] - 2026-11-27

### Features

- feat(ui-ng): tint the selected segmented option with the app accent (#845)

## [1.63.0] - 2026-11-27

### Features

- feat(foundation): double default radii and add squircle corners (#843)

## [1.62.0] - 2026-11-24

### Features

- feat(tabs): scroll the active tab into view and fade overflowing edges (#828)

## [1.61.2] - 2026-11-24

### Bug Fixes

- fix(toast): announce each toast once (#827)

## [1.61.1] - 2026-11-22

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.12.0 (#824)

## [1.61.0] - 2026-11-20

### Features

- feat(foundation): raise precision preset to 36px controls and 4px control radius (#815)

## [1.60.1] - 2026-11-20

### Bug Fixes

- fix(ui-ng): raise tabs and site chrome to 44px targets, AA text on accent buttons (#814)

## [1.60.0] - 2026-11-20

### Features

- feat(ui-ng): add an animated copy icon (#813)

## [1.59.0] - 2026-11-20

### Features

- feat(ui-ng): let flr-field label a composite control (#811)

## [1.58.1] - 2026-11-20

### Bug Fixes

- fix(ui-ng): theme flr-tree-select panel in dark mode (#810)

## [1.58.0] - 2026-11-20

### Features

- feat(ui-ng): add flr-combobox single searchable select (#808)

## [1.57.1] - 2026-11-19

### Bug Fixes

- fix(ui-ng): size buttons from --control-height like the other controls (#802)

## [1.57.0] - 2026-11-18

### Features

- feat(icons): redraw icon set and add hover animations (#803)

## [1.56.1] - 2026-11-18

### Bug Fixes

- fix(ui-ng): raise placeholder contrast to AA in the remaining text fields (#795)

## [1.56.0] - 2026-11-18

### Features

- feat(ui-ng): add flr-connection-card (#793)

## [1.55.0] - 2026-11-18

### Features

- feat(site-footer): make bottomRight optional (#791)

## [1.54.0] - 2026-11-18

### Features

- feat(foundation): add precision and soft style presets (#788)

## [1.53.1] - 2026-11-18

### Bug Fixes

- fix(ui-ng): outline the selected flr-segmented option (#781)

## [1.53.0] - 2026-11-18

### Features

- feat(ui-ng): resizable splitter component (#762)

### Bug Fixes

- fix(ui-ng): raise flr-input placeholder contrast to AA (#783)

## [1.52.5] - 2026-11-18

### Bug Fixes

- fix(ui-ng): handle Home and End in flr-segmented (#782)

## [1.52.4] - 2026-11-18

### Bug Fixes

- fix(ui-ng): scroll the flr-modal body so the footer stays reachable (#780)

## [1.52.3] - 2026-11-18

### Bug Fixes

- fix(ui-ng): animate org switcher collapse in step with the sidebar (#770)

## [1.52.2] - 2026-11-18

### Bug Fixes

- fix(ui-ng): animate app switcher collapse in step with the sidebar (#769)

## [1.52.1] - 2026-11-15

### Bug Fixes

- fix(ng): render user menu icons as svg (#760)

## [1.52.0] - 2026-11-14

### Features

- feat(ui-ng): markdown editor (#747)

## [1.51.0] - 2026-11-14

### Features

- feat(ui-ng): clickable shell breadcrumb crumbs (#743)

## [1.50.1] - 2026-11-12

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.8.0 (#722)

## [1.50.0] - 2026-11-11

### Features

- feat(ui-ng): site language picker with six new locales (#715)

## [1.49.0] - 2026-11-10

### Features

- feat(foundation): add radius token scale (#719)

## [1.48.0] - 2026-11-10

### Features

- feat(foundation): replace cream surfaces with cool slate neutrals (#714)

## [1.47.2] - 2026-11-10

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.6.0 (#716)

## [1.47.1] - 2026-11-10

### Refactoring

- refactor: apply sonar findings (#708)

## [1.47.0] - 2026-11-09

### Features

- feat(ui-ng): add markdown and code components (#707)

## [1.46.1] - 2026-10-31

### Bug Fixes

- fix(ui-ng): drop tree roles from flr-tree-select and expose its strings as inputs (#692)

## [1.46.0] - 2026-10-28

### Features

- feat(ui-ng): align tags and control radii with the admin styling (#685)

## [1.45.1] - 2026-10-25

### Bug Fixes

- fix(ui-ng): make flr-menu keyboard navigable (#679)

## [1.45.0] - 2026-10-20

### Features

- feat(ui-ng): add access picker component (#671)

## [1.44.7] - 2026-10-16

### Bug Fixes

- fix(ui-ng): drop unused position from banner (#663)

## [1.44.6] - 2026-10-16

### Bug Fixes

- fix(ui-ng): drop the left accent bar from banner (#662)

## [1.44.5] - 2026-10-11

### Bug Fixes

- fix(shell): mark only the most specific nav item active (#654)

## [1.44.4] - 2026-10-10

### Bug Fixes

- fix(ui-ng): honour reduced motion on the project switcher items and buttons (#652)

## [1.44.3] - 2026-10-10

### Bug Fixes

- fix(ui-ng): honour reduced motion on the collapsed switcher marks (#650)

## [1.44.2] - 2026-10-10

### Bug Fixes

- fix(ui-ng): let the collapsed rail switchers fill the rail (#648)

## [1.44.1] - 2026-10-07

### Bug Fixes

- fix(deps): update dependency @ferrlabs/ui-foundation to ^5.5.0 (#645)

## [1.44.0] - 2026-10-06

### Features

- feat(ui-ng): add a dropdown mode and localisable strings to flr-multi-select (#643)

## [1.43.0] - 2026-10-03

### Features

- feat(ui-ng): add a waitlist form component (#633)

## [1.42.1] - 2026-10-02

### Bug Fixes

- fix(ui-ng): keep the active nav icon readable on the dark shell (#625)

## [1.42.0] - 2026-10-02

### Features

- feat(ui-ng): list every product in the app switcher, tier shown when held (#623)

## [1.41.0] - 2026-10-02

### Features

- feat(ui-ng): collapse the sidebar from a panel icon in the shell topbar (#617)

## [1.40.1] - 2026-10-02

### Bug Fixes

- fix(ui-ng): point canonical, hreflang and site links at the trailing-slash URLs (#619)

## [1.40.0] - 2026-09-29

### Features

- feat(ui-ng): slide the segmented control thumb to the selection (#614)

## [1.39.0] - 2026-09-29

### Features

- feat(ui-ng): add a segmented control (#609)

## [1.38.0] - 2026-09-28

### Features

- feat(ui-ng): add a docs help link to PageHeader (#604)

## [1.37.1] - 2026-09-26

### Bug Fixes

- fix(ui-ng): a late session prefill no longer overwrites what the user typed (#592)

## [1.37.0] - 2026-09-26

### Features

- feat(ui-ng): ContactForm component for the shared contact page (#591)

## [1.36.2] - 2026-09-24

### Bug Fixes

- fix(ui-ng): paint comparison marks in text colours, not fill colours (#586)

## [1.36.1] - 2026-09-21

### Bug Fixes

- fix(ui-ng): collapse the rail switchers with the shell (#579)

## [1.36.0] - 2026-09-21

### Features

- feat(ui-ng): render the user menu at the bottom of the rail (#577)

## [1.35.1] - 2026-09-18

### Bug Fixes

- fix(ui-ng): take the review nits on the shell padding and switcherState (#562)

## [1.35.0] - 2026-09-18

### Features

- feat(ui-ng): map the FerrLabs apps endpoint onto the app switcher (#561)

## [1.34.0] - 2026-09-18

### Features

- feat(ui-ng): let each user choose which apps the switcher shows (#557)

### Bug Fixes

- fix(ui-ng): leave room under the last row of a full-bleed page (#559)

## [1.33.1] - 2026-09-18

### Bug Fixes

- fix(ui-ng): drop the sidebar edge behind the merged nav's rounded corner (#555)

## [1.33.0] - 2026-09-18

### Features

- feat(ui-ng): derive the app switcher list from the org's subscriptions (#550)

## [1.32.0] - 2026-09-17

### Features

- feat(ui-ng): merge the product rail into the nav column (#549)

## [1.31.4] - 2026-09-07

### Bug Fixes

- perf(ui-ng): run the annotated-textarea flip in the read phase (#535)

## [1.31.3] - 2026-09-07

### Bug Fixes

- fix(ui-ng): flip the annotated-textarea bubble by measuring it instead of guessing its height (#534)

## [1.31.2] - 2026-09-06

### Bug Fixes

- fix(ui-ng): make annotated-textarea diagnostics reachable without a pointer (#525)

## [1.31.1] - 2026-09-05

### Bug Fixes

- fix(ui-ng): flip the diagnostic bubble below a mark with no room above it (#517)

## [1.31.0] - 2026-09-05

### Features

- feat(ui-ng): annotated textarea that draws diagnostics under the text (#511)

## [1.30.0] - 2026-09-04

### Features

- feat(ui-ng): add a shared Tabs primitive (#508)

## [1.29.3] - 2026-09-04

### Bug Fixes

- fix(ui-ng): name the docs sidebar and toc landmarks (#506)
- fix(ui-ng): scroll the page area, not the document (#504)

## [1.29.2] - 2026-09-03

### Bug Fixes

- fix(ui-ng): render icon markup only from an allowlist, never raw (#500)

## [1.29.1] - 2026-09-03

### Bug Fixes

- fix(ui-ng): size the sidebar to the inset surface, not the viewport (#498)

## [1.29.0] - 2026-09-03

### Features

- feat(ui-ng): add a paged() helper for client-side paging (#494)

## [1.28.0] - 2026-09-02

### Features

- feat(docs): expand every sidebar section by default (#487)

## [1.27.3] - 2026-08-31

### Bug Fixes

- fix(ui-ng): clear the last contrast, landmark and empty-header failures (#482)

## [1.27.2] - 2026-08-31

### Bug Fixes

- fix(ui-ng): name the sidebar nav, colour empty states and drop accent-as-text (#480)
- fix(a11y): link flr-field label and messages to the projected control (#432)
- fix(a11y): put menu ARIA on the trigger and link field labels to their controls (#430)

## [1.27.1] - 2026-08-31

### Bug Fixes

- fix(ui-ng): colour chart labels and avatar initials instead of dimming them (#478)
- fix(foundation): darken ink-3 so captions clear AA on app surfaces (#474)
- fix(deps): hold the Jest family at 30.4 so the Storybook runner works (#476)
- fix(ci): build ui-ng before the showcase in the accessibility job (#467)

## [1.27.0] - 2026-08-29

### Features

- feat(docs): collapse the docs sidebar sections (#465)

## [1.26.0] - 2026-08-26

### Features

- feat(ui-ng): add the account slot, inset the surface and mark the current app (#453)

## [1.25.2] - 2026-08-25

### Bug Fixes

- fix(ui-ng): keep dark product marks visible on the app rail (#449)
- fix(ui-ng): expose the package root in the source exports map (#447)

## [1.25.1] - 2026-08-25

### Bug Fixes

- fix(ui-ng): let the project switcher fill the sidebar brand row (#442)
- fix(ui-ng): give the app rail solid tiles and accent logos (#444)

## [1.25.0] - 2026-08-24

### Features

- feat(ui-ng): add flr-app-rail and a shell rail slot (#437)

## [1.24.2] - 2026-08-21

### Bug Fixes

- fix(docs): keep the current path on On this page anchors (#417)

## [1.24.1] - 2026-08-19

### Refactoring

- refactor(ui): drop @ferrlabs/ui-astro now that every site is Angular (#407)

## [1.24.0] - 2026-08-18

### Features

- feat(ui-ng): absorb the editorial primitives the app forks duplicate (#405)
- feat(ui): define semantic status tokens and fix status contrast in dark mode (#404)

## [1.23.0] - 2026-08-18

### Features

- feat(ui-ng): give every design token a fallback so components render without the stylesheet (#402)

## [1.22.0] - 2026-08-18

### Features

- feat(ui-ng): let a site declare the locales it actually ships (#401)

## [1.21.0] - 2026-08-17

### Features

- feat(ui-ng): give the bar chart a hover tooltip and a left scale (#391)

## [1.20.0] - 2026-08-16

### Features

- feat(ci): ajoute l'analyse SonarQube (#362)

### Bug Fixes

- fix(ui-ng): ship the CDK overlay container styles with the components that need them (#385)
- fix(ui-ng): open switcher tools in a new tab instead of replacing the current app (#384)

## [1.19.1] - 2026-08-16

### Bug Fixes

- fix(ui-ng): dismiss the app switch overlay on bfcache restore and lift it to the top layer (#382)

## [1.19.0] - 2026-08-14

### Features

- feat(ui-ng): let the brand switcher carry internal tools, starting with Storybook (#371)

## [1.18.0] - 2026-08-14

### Features

- feat(ui-ng): add a Pagination component (#365)
- feat(showcase): rebuild the Storybook on @storybook/angular (#369)

### Refactoring

- refactor(ui): drop @ferrlabs/ui-react and the React showcase (#368)

## [1.17.0] - 2026-08-05

### Features

- feat(ui-ng): add flr-status-bars for uptime timelines (#348)

## [1.16.1] - 2026-08-04

### Bug Fixes

- fix(ui-ng): relaie l'attribut form du bouton et espace les actions de modale (#346)

## [1.16.0] - 2026-07-31

### Features

- feat(ui-ng): distinguish a loading multi-select from an empty one (#339)
- feat(ui-ng): resolve cross-product links at runtime (#327)

## [1.15.0] - 2026-07-29

### Features

- feat(ui-ng): composant bar-chart sans dependance (#334)

## [1.14.0] - 2026-07-29

### Features

- feat(ui-ng): composant tree-select groupe et pliable (#332)

## [1.13.0] - 2026-07-28

### Features

- feat(ui-ng): composant multi-select filtrable (#330)

## [1.12.0] - 2026-07-28

### Features

- feat(foundation): explicit cursor affordance in @layer base for buttons, inputs, ARIA roles (#286)

### Bug Fixes

- fix(ui-ng): drop the active sidebar item's left bar (#328)
- fix(ci): repair renovate-rebase.yml truncated by the pin sweep (#316)
- fix(ci): install pnpm 11 in the showcase Dockerfile to satisfy engines.pnpm (#304)

## [1.11.0] - 2026-07-15

### Features

- feat(ci): dispatch Renovate when the rebase box is ticked (#295)

### Bug Fixes

- fix(ui-ng): align the comparison header with the site page-title scale (#297)

## [1.10.0] - 2026-07-15

### Features

- feat(ui-ng): own the comparison section header (eyebrow, heading, lead) (#294)

## [1.9.1] - 2026-07-14

### Bug Fixes

- fix(ui-ng): render ComparisonTable in the mono font token (#293)

## [1.9.0] - 2026-07-13

### Features

- feat(ui-ng): make ComparisonTable cell aria-labels translatable (#292)

## [1.8.0] - 2026-07-13

### Features

- feat(ui-ng): add ComparisonTable for Why-<product> feature comparisons (#288)

## [1.7.0] - 2026-07-04

### Features

- feat(ui-ng): shell breadcrumb-lead slot + site-switcher showTriggerMeta toggle (#275)

## [1.6.0] - 2026-07-04

### Features

- feat(ui-ng): navbar site switcher component + breadcrumb-level shell slot (#272)

## [1.4.1] - 2026-07-04

### Bug Fixes

- fix(site-navbar): neutral ink for active language option instead of brand accent (#271)

## [1.4.0] - 2026-06-27

### Features

- feat(site-chrome): runtime locale (LOCALE_ID) + factory provider + export locale helpers (#253)

## [1.3.0] - 2026-06-27

### Features

- feat(site-chrome): shared marketing Navbar/Footer/Shell (#251)
- feat(foundation): add bell icon for notifications (#247)
- feat(showcase): brand + dark-mode selectors in Storybook toolbar (#246)

## [1.1.0] - 2026-06-21

### Features

- feat(docs): replace version chip row with a select dropdown (#242)
- feat: containerize storybook showcase for internal hosting (#236)

### Bug Fixes

- fix: build workspace deps before storybook (dist exports) (#239)
- fix: full pnpm install for storybook image (phantom font deps) (#238)
- fix: copy tsconfig.base.json into storybook image build (#237)

## [1.0.1] - 2026-06-20

### Bug Fixes

- fix(brand-dropdown): remove FerrLens from app switcher (#235)

## [1.0.0] - 2026-06-18

### Breaking Changes

- refactor(foundation)!: drop legacy Inter/JetBrains tailwind token files (#202)
- refactor(ui)!: rename @ferrlabs/ui package to @ferrlabs/ui-react (#190)
- feat(ui)!: drop org initial badge from OrgDropdown trigger in expanded mode (#148)
- fix(react)!: default Button primary background to var(--color-accent), not slate ink (#87)
- refactor(primitives)!: rename AppFooter → Footer (App prefix dropped, deprecated alias kept) (#76)
- refactor!: realign primitives + showcase to editorial @ferrlabs/ui-react design system (#74)

### Features

- feat(docs): add @ferrlabs/ui-ng/docs versioned-docs layout (#227)
- feat(ui-ng): add entity-switcher and page chrome (ProjectSwitcher, SiteCard, PageHeader) (#220)
- feat(ui-ng): add app-chrome tier (Shell, Sidebar, Avatar, LogoMark, Menu, UserMenu, BrandDropdown) (#218)
- feat(ui-ng): add overlay tier (Modal, Drawer, Toast) on @angular/cdk (#215)
- feat(ui-ng): port core and form primitives to Angular (#213)
- feat(ui-ng): scaffold the Angular 22 design-system library with Button (#192)
- feat(react): NavItem onClick/danger/disabled + AsyncOrgSelect (#178)
- feat(react): add EntitySwitcher, OrgChip, renderTrigger + collapsed on ProjectSwitcher (#175)
- feat(primitives): add InputGroup to glue form controls into one bordered unit (#174)
- feat(foundation): two-tone the FerrLens logo (loupe in accent teal, grid in slate) (#164)
- feat(astro/PreFooterCTA): reshape bold variant to dark slate card (#163)
- feat(astro/PreFooterCTA): variant='bold' + teal accent (#161)
- feat(astro/navbar): add 'trailing' slot to editorial mode for user menus (#159)
- feat(ui): rebuild Icon against foundation@4 + accept title prop, re-export icons map (#157)
- feat(astro): add Icon.astro that renders any foundation IconName (#156)
- feat(astro,foundation): register ferrlens as a product (teal accent, between vault and flow) (#155)
- feat(foundation): add zap, sparkles, bookmark, mail, dns, circleSlash, arrowRight icons (#154)
- feat(foundation): expose ferrlens loupe mark as both icon registry entry + standalone svg (#153)
- feat(brand): add FerrLens (teal #14b8a6) to BrandDropdown + LogoMark (#151)
- feat(ui): rename SiteSwitcher to ProjectSwitcher and add OrgSwitcher (#147)
- feat(ui): add SiteSwitcher popover and replace unicode chevron with svg in SiteCard (#146)
- feat(ui): add SiteCard and SiteFavicon for site-first sidebars (#145)
- feat(ui): Shell actions[] + projectSlot for sidebar OrgDropdown (#138)
- feat(icons): add sidebar icons for product apps (#133)
- feat(ci): trigger ad-hoc Renovate scan after publish (#126)
- feat(ui): Shell topbar — onSearch button (⌘K) + global cmd+K shortcut + userMenu slot (#115)
- feat(ui): add 'admin' to BrandDropdown, ADMIN_APP export + section grouping (#114)
- feat(ui): meta-package re-exporting primitives + react via subpath exports (UI#105 phase 1.2) (#107)
- feat(ui-foundation): merge icons + styles + tailwind into single package (UI#105) (#106)
- feat(primitives): add Sparkline component (#96)
- feat(primitives,react): smooth Sidebar collapse animations (#92)
- feat(react,primitives): add OrgDropdown + Sidebar projectSlot for org switching (#91)
- feat(primitives,showcase): wire Sidebar brand cell for BrandDropdown by default (#89)
- feat(primitives): Wave 8 menu/disclosure (Menu, Accordion, Breadcrumb, Chip, Code+CodeBlock) (#73)
- feat(primitives): Wave 7 specialized form (SearchField, Slider, FileUpload, Combobox, DatePicker, Stepper) (#72)
- feat(primitives): Wave 6 data display (DataTable, Pagination, KeyValue, StatCard, Timeline, ProgressBar) (#71)
- feat(primitives): Wave 5 layout (PageHeader, Navbar, Sidebar, AppFooter, Container, Divider) (#70)
- feat(primitives): Wave 4 display (Badge, Card, Skeleton, Spinner, EmptyState, Avatar, Tabs, Banner) (#69)
- feat(primitives): Wave 3 overlays (Modal, Drawer, Toast, Tooltip, Popover) + ToastProvider hook (#68)
- feat(primitives): Wave 2 form (Select, Checkbox, Switch, Radio, RadioGroup) + Button hover shadow + cursor across all (#67)
- feat(showcase): Storybook 8 + Wave 1 stories + 6-product theme switcher (Refs FerrLabs/UI#63) (#65)
- feat(primitives): add @ferrlabs/ui-primitives with Button, Field, Input, Textarea, Submit (Refs FerrLabs/UI#63) (#64)
- feat(ui): point app switcher to app.* subdomains and reorder products (#54)
- feat(react): polish BrandDropdown + add UserMenu (#47)
- feat(astro,styles): add 'amber' accent for FerrFleet brand (#45)
- feat(react): add BrandDropdown component for app switching (#42)
- feat(react): add AuthLayout + AuthField + AuthSubmit + AuthDivider (#41)
- feat(react): add product-app chrome (AppShell + AppLogoMark + PageHeader + Stat + Tag + Avatar + AppButton + CommandHint) (#40)
- feat(astro): generic Navbar + Footer with full prop API for cross-product reuse (#35)
- feat(styles): add Firefox scrollbar-width support + thumb hover (#32)
- feat(styles): editorial design system primitives — paper palette, container, btn, eyebrow, dark theme (#25)
- feat(ui-astro): Navbar docs integration (activePage + hideLanguageToggle + slots) — 0.6.0 (#24)
- feat(ui-astro): Navbar + Footer + PreFooterCTA + sticky-bottom layout (#23)
- feat: add @ferrlabs/styles package — Fraunces + DM Mono + Tailwind + brand tokens (#22)
- feat(ui-astro): ship rich LanguageSelect with globe icon, caret, and soft-fallback FR option (#14)
- feat: publish to github packages npm registry (#10)
- feat: port reusable components and auth pages from FerrFlow-Cloud app (#3)
- feat: bootstrap pnpm workspace with 5 packages (#2)

### Bug Fixes

- fix(ui-ng): build library in partial compilation mode (#231)
- fix(ui-ng): auto-size projected icon SVGs in sidebar/menu/switcher/site-card slots (#224)
- fix(ci): publish ng-packagr libs (ui-ng) from dist/ (#222)
- fix(foundation): define --color-accent and --color-fg token contract (#201)
- fix(tabs): add arrow-key roving focus per WAI-ARIA tabs pattern (#203)
- fix(errorboundary): theme fallback from design tokens with configurable home href (#206)
- fix(ci): set @parcel/watcher allowBuilds to false so pnpm stops failing on ignored build scripts (#193)
- fix(ui): add .js extensions to relative imports for Node ESM resolution (#158)
- fix(logomark): use the loupe+pixel-grid mark for ferrlens (matches design bundle 03/Loupe) (#152)
- fix(orgdropdown): drop trigger chevron — card affordance is enough (#150)
- fix(sidebar): intercept SidebarItem click for SPA nav (preserve cmd/ctrl/shift for new tab) (#149)
- fix(brand-dropdown): instant navigation + portal overlay shown only on slow connection (#143)
- fix(brand-dropdown): preserve collapse footer when app switcher is open (#141)
- fix(ui): pass sidebar collapsed state into projectSlot (#140)
- fix(ui): prevent brand cluster text from wrapping during sidebar collapse (#139)
- fix(deps): regen lockfile after workspace:^ change in #135 (#137)
- fix(ui): use workspace:^ for ui-foundation dep so consumers can pull patches (#135)
- fix(ui): document subpath exports + collision rationale on the top-level index (#117)
- fix(showcase): pin storybook addon-themes + react-vite to v8 (was 10, broke builder-vite resolution) (#116)
- fix(showcase): update @source paths to ui/foundation (post-merge of primitives/react) (#112)
- fix(ci/publish): include foundation + ui in publish matrix and FerrFlow versioning (#109)
- fix(ci): build all packages topologically (was missing ui-foundation + ui) (#108)
- fix(react): pin workspace primitives + icons via workspace:^ to avoid stale-version publish (#98)
- fix(ci): drop redundant build step from PR CI (#93)
- fix(ci): build library packages before showcase typecheck (#90)
- fix(react): scale FerrLabs LogoMark brackets to match Footer.astro ratio (was 86%, now 47%) (#88)
- fix(showcase): demo Sidebar with project switcher matching app-shell.jsx (#85)
- fix(primitives): Sidebar matches Shell pixel-near (Fraunces serif items, accent left bar, project switcher built-in) (#78)
- fix(showcase): wire @tailwindcss/vite into Storybook viteFinal so utilities compile (#66)
- fix(react): BrandDropdown hover area fills the full sidebar header height (#61)
- fix(react): keep AppShell project switcher visible (icon-only) when sidebar is collapsed (#59)
- fix(react): rebalance FerrLabs [FL] mark so the closing bracket no longer overlaps FL (#57)
- fix(react): use middle-dot separator in BrandDropdown tooltip (#52)
- fix(ci): use curl instead of gh CLI for cross-repo dispatch (#51)
- fix(react): show current app name in BrandDropdown tooltip (#50)
- fix(ci): rename dispatch secret FERRFLOW_DISPATCH_TOKEN → FERRLABS_DISPATCH_TOKEN (#49)
- fix(astro): legacy Navbar border now scroll-aware (was permanent) (#39)
- fix(astro): prevent mixed-content warning on PreFooterCTA mailto form (hijack submit, build mailto in JS) (#38)
- fix(astro): use is:global on Navbar styles (runtime .scrolled was tree-shaken) (#37)
- fix(ci): typecheck and build only changed packages (#30)
- fix(ci): publish only the bumped package on release tag (#29)
- fix(ui-react): add passwordStrength lib, align export shapes; skip ui-auth typecheck (#12)
- fix(ci): use NODE_AUTH_TOKEN in .npmrc and install steps (#11)
- fix(icons): drop deprecated moduleResolution: node (node10) (#9)
- fix(ci): add pnpm-lock.yaml (#8)
- fix(ci): pin pnpm version for action-setup@v5 (#7)

### Refactoring

- refactor(ui): drop tag/description from BrandDropdown app rows, keep app name only (#113)
- refactor(react): Shell composes Sidebar/SidebarSection/SidebarItem from ui-primitives (#94)
- refactor(showcase): reorganize stories into 8 functional categories (#86)
- refactor(primitives): wave 6 specialized form editorial style (#84)
- refactor(primitives): wave 8 disclosure editorial style (#83)
- refactor(primitives): wave 5 form basics editorial style (#82)
- refactor(primitives): wave 7 data editorial style (#81)
- refactor(primitives): wave 4 display editorial style (Card, Skeleton, Spinner, EmptyState, Tabs, Banner) (#80)
- refactor(primitives): wave 3 overlays editorial style (Modal, Drawer, Toast, Tooltip, Popover) (#79)
- refactor(primitives): Navbar + Sidebar editorial style matching real ferrlabs.com / Shell (#77)
- refactor(primitives): AppFooter editorial style (paper/ink, Fraunces, mono uppercase cols) matching real ferrlabs.com footer (#75)
