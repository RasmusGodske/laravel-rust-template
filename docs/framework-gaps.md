---
description: Where Laravel for Rust fell short for this template, and the one place each workaround lives.
---

# Framework gaps

Each gap names the workaround, which lives in one place behind its own module.

## The typegen crate does not match the framework version

`laravel-rust-typegen` 0.2.0 depends on `laravel-rust` 0.1, so it cannot be used with 0.3.0: its
`Page` and `SharedProps` types are different types from the framework's. The template uses
`laravel-rust-wayfinder` 0.3.4 and `ts-rs` instead.

Workaround: none needed in code; see the next gap for the output.

## Generated types come in one tree, not per module

Wayfinder writes all page types into one `pages.ts` and its route functions under a folder named
after the Rust handler path. The template wants each module's types beside the module.

Workaround: `harness/typegen/` splits the output by name. A type belongs to the module whose
PascalCase name starts it, a page to the module named by the first segment of its component. The
Rust side only registers the provider, in `src/modules/typegen`.
`npm run types:generate` writes, `npm run types:verify` fails when the committed output is stale.

## Wayfinder needs a `pages` folder next to its output

It checks that each page component exists as a file under `<output>/pages`. The template keeps its
connected pages under `connected-components/modules`.

Workaround: the generator script links `connected-components/modules` as `pages` into its staging
folder, so nothing in the source tree is a symlink.

## Models always derive `Serialize`

`#[model]` derives `Serialize`, so the compiler cannot keep a model out of a page. The
`model-in-view` check does it by reading the source.

## The generated route runtime fails `noUncheckedIndexedAccess`

`wayfinder/index.ts`, which Wayfinder writes, does not type check with `noUncheckedIndexedAccess`.
The template leaves that option off for the whole frontend rather than hand-editing a generated
file.

## The framework's session guard assumes a password on the user

`auth.session::<model::Users<User>>()` and `Authenticatable` read a `password` hash from the user
model, which this template forbids (sign-in methods are built on top of the user, and the user holds
no secret). The template does not use the guard: the `authentication` module's one extractor builds the
`Actor` from a session row it owns, and `require_signed_in` is its middleware.

## `hash::check_login` is not public

The framework has a constant-time login check (`hash::check_login`) but does not export it. The
password method hashes the given password when there is no row to compare against, so an unknown email
costs about what a wrong password does.

## `#[validate(authenticated)]` asks the framework's guard

An input that declares `authenticated` refuses everyone whom the framework's own session guard does not know,
and this template does not use that guard (see above): every signed-in person would get a `401`. Inputs
declare `anyone` instead; who may act is decided by the route's space (the signed-in stack) and by the
module's on-behalf service, which asks its authorization service. A test per entry point catches a missing check.

## Nested Inertia middleware does not merge

Every `inertia::middleware(..)` installs its own Inertia layer, and the innermost one wins: the shared props, the error page
and the root view of an outer one are dropped for the routes inside. A shell that attached its own Inertia middleware to its
prefix therefore lost the one-time `status` message on every page of that shell.

Workaround: the web shell module owns the one Inertia middleware of the web routes, attached globally. A shell only tags its
routes with a plain middleware (`in_app_shell` and the others, which write the shell into the request's context), and the root
shares the layout data lazily, so it runs when the page renders and asks the shell the route's group named. A test
(`tests/modules/web_shell`) proves `status` still reaches every page.

## Wayfinder allows one set of shared props

Only one struct may derive `SharedProps`, so the shells' layout data cannot each be shared props. They sit under one prop,
`shell`, a union tagged with `kind`, which the web shell module's `SharedProps` struct declares (so the type is generated) and the
middleware replaces with the lazy value.

## The root view's preload hint

The default root view builds the page file for Vite's preload from the component name, which is wrong for a page in a nested
module (`modules/` sits between the segments). The web shell module renders the root view itself and passes the page file.
