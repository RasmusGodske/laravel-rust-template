---
description: "The routes-tree check (R7): every route is in `src/routes/{web,api,webhooks,mcp}/`: each folder has a `mod.rs` barrel that alone sets groups, prefixes and middleware, route files list routes and point only at `public::handlers::<their kind>`, no module has routes of its own, the web folder mirrors the URL tree (`public.rs`, `dev.rs`, `auth/`, `app/`, `adm/`, `mobile/{auth,app}/`), and nothing, a barrel included, removes the middleware a parent prefix added."
---

# routes-tree (R7)

**The build fails when:** every route is in `src/routes/{web,api,webhooks,mcp}/`: each folder has a `mod.rs` barrel that alone sets groups, prefixes and middleware, route files list routes and point only at `public::handlers::<their kind>`, no module has routes of its own, the web folder mirrors the URL tree (`public.rs`, `dev.rs`, `auth/`, `app/`, `adm/`, `mobile/{auth,app}/`), and nothing, a barrel included, removes the middleware a parent prefix added.

## Why

A route file that sets its own prefix or middleware can put an admin page in the public space, and a route that points at the wrong kind of handler serves a browser page from the API. One tree, one folder per kind, one barrel per folder that sets groups and middleware once, means reading a barrel shows the rules of a space and reading a file shows only its routes. A module owns no routes: the tree is where every route there is can be found.

## How to fix

put the route in the file of its domain under src/routes/<kind>/, set prefixes and middleware only in that folder`s mod.rs, and point at `<module>::public::handlers::<kind>::<handler>` with the kind of the folder.

## Where it lives

`harness/checks/routes-tree.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs routes-tree`.
