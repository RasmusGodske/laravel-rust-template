---
name: inertia-frontend
description: Builds Inertia v3 and Vue 3 pages in this project's layout (pure pages, connected twins, stock components, generated types). Use when creating or editing files under resources/js/ or wiring a page to a Rust handler.
---

# Inertia frontend (Vue 3, in this project's layout)

Server side, `<docs>/inertia.md` (find it with `node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs`) says how handlers render pages.
This project has its own frontend layout: read [docs/modules.md](../../../docs/modules.md) and [the component rules](../../../harness/docs/checks/component-boundaries.md) first.

## Where things go

- `resources/js/stock-components/` are building blocks from the registry. Use them for every control (`Button`, `TextInput`, ...);
  a raw `<button>`, `<input>`, `<select>` or `<a href>` fails lint. Colour only with semantic tokens (`bg-card`, `text-muted-foreground`).
- `resources/js/domain-components/modules/<module>/pages/<Name>Page/` is a **pure page**: props in, events out. It never imports Inertia,
  the router, `axios`, route helpers or stores, and never reads `window`, the clock or the locale. Its props are the generated type of the
  Rust page struct (`defineProps<CarIndex>()`). Each page has fixtures typed against its props and a Vitest test.
- `resources/js/connected-components/modules/<module>/<Name>.vue` is its **connected twin**: it receives the Inertia props, owns requests
  and navigation (`router.visit(show(id))` with the generated route functions) and renders the pure page inside `AppFrame` (signed in) or
  `GuestFrame`. Breadcrumbs come from the page's own props.
- `resources/js/domain-components/modules/<module>/generated/` is **generated** from the Rust types and routes: never edit it. After a change
  to a page struct or a route, run `npm run types:generate` and commit the result.

## Adding a page

1. Rust: a `#[derive(Page)] #[page("module/Name")]` struct named `<Module><Name>ViewData` with `breadcrumbs: Vec<Breadcrumb>`, built by the module's on-behalf service; a handler; a route in the module's route file.
2. `npm run types:generate`.
3. A connected twin file `connected-components/modules/<module>/<Name>.vue` (the page component name is its path), and the pure page with its fixtures and test.
4. `npm run qa`, then `npm run screenshot -- /the/path out.png` to look at it.

## Text and direction

- Every word a person reads is a key in the module's `translations/en.ftl` **and every other language file** (write them in the same run), used as `t('<key>')`:
  `const t = useTranslate(() => props.componentEnvironment)` from the module's `generated/translations`. Run `npm run types:generate` after adding keys.
  A number that changes the wording (`{ $count -> [one] ... *[other] ... }`) is passed, never compared in the page. The lint `template/no-plain-text` lists any text left in a template.
- Layout uses start and end (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `rounded-s`, `border-e`), never left and right; an arrow or chevron that means a direction gets `directionalIcon` (`@/stock-components/lib/directionalIcon`). Numbers, charts and phone numbers keep `dir="ltr"`.
- The language and direction come from the environment (`componentEnvironment.locale`, `.direction`), which the root sets from the server's choice. See [translations](../../../docs/translations.md).
