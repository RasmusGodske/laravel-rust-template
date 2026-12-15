---
type: orientation
title: Stock components
description: Pure, domain-agnostic Vue 3 building blocks on Vercel's UI SDK, kept in the template; what is in this folder and the rules that hold it.
---

# Stock components

Buttons, inputs, tables, dialogs and page frames that know nothing of any product's domain: props in, events out. They are built on
[UI SDK](https://www.npmjs.com/package/@ui-sdk/vue) (pinned exactly, it is a beta). A project made from the template owns its copy;
what changed in a component between template versions is in the [CHANGELOG](../../../CHANGELOG.md).

## Layout

- `primitives/`, `patterns/`, `shells/`: the components, one folder each. A primitive composes no other component, a pattern composes
  primitives, a shell is a whole-page frame. Each folder's `index.ts` is its public surface.
- `ui/`: private parts the components are built on.
- `lib/`: helpers the components share.
- `styles/tokens.css`: the semantic design tokens. No component uses a raw palette class.
- `testing/`: helpers for the tests of components.
- `lint/`: the ESLint plugin (`stock/…` rules) and the config blocks `eslint.config.js` uses.
- `docs/`: [the rules](docs/component-packages.md), [the design tokens](docs/tokens.md).

## Rules

The folder is **pure**: no session, router, server or app code. It imports only its own folder (`@/stock-components/…`) and the
UI library and the packages `lint/allowedImports.js` names. It is **sized by the parent's width**, never the screen's: container
queries, not `sm:` or `matchMedia`. `npm run qa` holds it to this (ESLint with the `stock/…` rules, the component-boundaries and
design-token checks) and runs the component tests beside it.
