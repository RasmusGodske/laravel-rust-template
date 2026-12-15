---
type: binding-rule
title: Component rules
description: The rules every stock component follows, the shape of a component folder, purity, tokens, and the check that fails the build for each rule.
---

# Component rules

The stock components are the building blocks a screen is made from: buttons, inputs, tables, dialogs, page frames. They
know nothing of any product's domain. They live in this folder of the template, and a project that came from the template owns its copy. Every rule
below has a check, and `npm run qa` runs them all; a failing check names its rule, links here and says how to fix it. A change to a
component goes in the template's [CHANGELOG](../../../../CHANGELOG.md).

| Rule | The build fails when | Check |
| --- | --- | --- |
| [A component is a folder](#a-component-is-a-folder) | a pure component imports connected code, or a file imports past a folder's `index.ts` | `harness/checks/component-boundaries.mjs` (R4) |
| [Pure](#pure) | a component imports Inertia, axios, the app, or reads the window, the clock, the locale or the screen size | `eslint` (`no-restricted-imports`, `stock/no-browser-access`, `stock/layout-from-own-width`) |
| [Semantic tokens only](#semantic-tokens-only) | a class is a raw palette colour or a token the theme lacks | `harness/checks/design-tokens.mjs` |
| [No silent suppressions](#no-silent-suppressions) | a suppression has no reason | `stock/disable-needs-description` |
| [No trace of a company](#no-trace-of-a-company) | a forbidden word is in a file, a path, a commit, an author or a branch | `harness/checks/forbidden-words.mjs` |

Every lint rule has a test that shows it catches what it names (`lint/rules/*.test.ts`).

## A component is a folder

```
primitives/Button/
├── index.ts            the public surface: only what it exports may be imported from outside
├── Button.vue          exported by index.ts
├── button.styles.ts    a private part: only this folder imports it
├── Button.fixtures.ts  sample data, typed against the props; pure
├── Button.harness.ts   the test helper that renders it and finds its parts
└── Button.test.ts      tests, beside the component; never published
```

- A **primitive** composes no other component. A **pattern** composes primitives (and other patterns). A **shell** is a
  whole-page frame. Primitives never import patterns.
- Outside a folder, import the folder (`@/stock-components/primitives/Button`), never a file inside it. Besides the
  index, a folder's `*.fixtures.ts` and `*.harness.ts` may be imported from outside.
- Folders named `helpers`, `utils`, `common`, `shared` or `misc` do not exist: name a folder for what it holds.
- Every npm package a file imports is listed in the app's `package.json` and in `dependencies.json`.
- A comment says why; it never cites a tracker number.

## Imports are allowed, not assumed

`lint/allowedImports.js` is the one file that says what a component may import. It names every npm package, keyed by
name, with the reason it is here and the layers (or single components) that may use it, and it writes down the
direction between the layers: shells, then patterns, then primitives, then ui, then lib, each importing only what is
below it. Adding a dependency is a change to the file, reviewed as one. The rule `stock/allowed-imports` holds every component to it.

## Pure

A component takes props and emits events. It never imports Inertia, axios, a router or route helpers, never imports the
app (`@/…` beyond `@/stock-components/…`), and never reads `window`, the clock, the locale or the screen size: those come
in through the `componentEnvironment` prop. An overlay opens into `componentEnvironment.viewport`. A component picks its
layout from its own width (container queries), never from a screen breakpoint.

## Semantic tokens only

`styles/tokens.css` is the one source for colour, type, spacing, radius and motion ([the tokens](tokens.md)). A component
draws colour with `bg-muted`, `text-body`, `border-border` and the like, never `bg-slate-200`. There is no dark theme
yet; semantic tokens keep one possible.

The UI SDK (`@ui-sdk/core`, `@ui-sdk/vue`) is a beta and is pinned to an exact version.

## No silent suppressions

`eslint-disable` and `@ts-expect-error` say why on the same line (`stock/disable-needs-description`). The template's
`suppressions.json` counts the suppressions of the rest of the code and may only go down.

## No trace of a company

Neither the code, the tests, the docs, the commit messages, the authors nor the branch names name a company or a product
the components were once part of. The list of forbidden words is kept outside the repository (`FORBIDDEN_WORDS`), so the repository never
names a word it forbids; locally, `FORBIDDEN_WORDS="word1,word2" npm run qa` checks against your own list. Sample data
uses `example.com` and invented names.
