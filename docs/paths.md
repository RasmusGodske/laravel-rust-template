---
description: The URL tree of the app. Areas and protection segments first, each prefix one access level with its middleware set once; then plural REST resources. The rules, the checks that enforce them and where each lives.
---

# Paths

The paths of the app form a tree of funnels. Every prefix is a junction where behaviour for everything below it is set once (who may reach it, rate limits, which shell frames it), and nothing below a prefix is an exception to it. The rules below are the template's rules for it.

```text
/                              public content
/.well-known/...               public discovery documents
/auth/sign-in                  signing in (public, rate limited)
/dev/inbox                     local tools (public, only where the app runs locally)
/app/cars                      signed in
/app/cars/create
/app/cars/{car}/edit
/app/settings/security
/app/settings/users                signed in, administrators (the people; the machines are /app/settings/service-accounts)
/mobile/auth/sign-in           the phone, public
/mobile/app/cars               the phone, signed in
/api/oauth/token               stateless: API, webhooks, MCP
```

## The rules

1. **Every path starts with its area**: `/auth`, `/app`, `/adm` (only redirects to the old administration's new places), `/dev`, `/mobile`. The prefix is written once, in `WebArea` (`support/runtime/web_areas`), and set once, in a route barrel.
2. **Directly under an area sit only protection segments, never features**: the mobile area has `/mobile/auth` and `/mobile/app`; `/app` and `/adm` are each one segment. Public content sits at the root. A feature is always one level further down.
3. **A prefix has one access level and one stack**: the middleware of every route under it is the same, attached at the prefix in a barrel and never on a single route. The stacks are in the table below.
4. **No route removes what a parent added**: `without_middleware` does not exist in the app. A route that must not have a prefix's middleware does not belong under that prefix.
5. **Resources are plural REST**: `/app/cars`, `/app/cars/create`, `/app/cars/{car}`, `/app/cars/{car}/edit`. Changes use POST, PUT and DELETE; a GET only reads.
6. **No level mixes fixed words and parameters, except `create`.** Another action on one record goes after its id (`/app/cars/{car}/archive`).
7. **Nest to list or create children, never to address one** (`/app/plans/{plan}/triggers`, then `/app/triggers/{trigger}`). A path with two parameters marks the later ones as scoped ids, `{scoped_issue}`, so the exception is visible in the path.
8. **Lowercase, words joined with hyphens** (`/auth/forgot-password`).
9. **A public API carries its version** (`/api/v1/...`) once there is one; the OAuth endpoints of the MCP server are protocol paths and stay as the protocol names them.
10. **No path is written out**: the backend finds a path from the handler that handles it (`RoutePathQueryService`, `Redirect::route`), and the frontend uses the generated route helpers (`show(id)`); the `template/no-written-out-paths` lint fails on a path in a page.
11. **A route that receives a file is a space of its own, with its limit written once.** The framework refuses a request body over 2 MB with a 413 before the handler runs, and nothing else says so: a service that allows 25 MB and answers "too big" itself is wrong above 2 MB. A route that takes more has the stack rate limit + `LimitBody::megabytes(n)`, attached at its prefix in the barrel (`src/routes/api/mod.rs`), with `n` a little above what the service allows so that the service says it is too big and the server does not. Its test sends the service's limit plus one byte and asserts the service's own answer, never only "not a success" (a 413 passes that). The space is listed in `every_other_route_is_in_exactly_one_space_with_its_whole_stack`.

| Area | Prefix | Stack (after the web group) | Shell | Routes |
| --- | --- | --- | --- | --- |
| public content | `/` | rate limit | public | `src/routes/web/public.rs` |
| signing in | `/auth` | rate limit | public | `src/routes/web/auth/` |
| local tools | `/dev` | rate limit | public | `src/routes/web/dev.rs` |
| the app | `/app` | signed in | app | `src/routes/web/app/` |
| old administration addresses | `/adm` | none: redirects into the app | none | `src/routes/web/adm/` |
| the phone, signing in | `/mobile/auth` | rate limit | mobile | `src/routes/web/mobile/auth/` |
| the phone, signed in | `/mobile/app` | signed in on the phone | mobile | `src/routes/web/mobile/app/` |

The phone is not an API. Its pages are web pages on the same Inertia stack, framed by the mobile shell, and a person signed in on the phone has the same session as in the app.

## What enforces it

- `tests/modules/support/modules/runtime/modules/web_areas/route_tree.rs` reads the registered routes (`app.routes()`, the same list as `route:list`) and fails on: a feature at the root or directly under `/mobile`; a route whose stack is not its area's whole stack (missing, or extra); a level that mixes fixed words and parameters; two parameters without the scoped marker; a path that is not lowercase with hyphens; a GET handler that uses a creation, update or deletion service (the one exception is a path ending in `/callback`, another system's redirect back to us). Each rule has a fixture that breaks it and a test that proves it fails.
- `routes-tree` (`harness/checks`) fails on `without_middleware` anywhere, on a route file that sets a prefix or middleware, and on a web folder that does not mirror the tree.
- `middleware-in-routes` fails on middleware attached outside `src/routes/`.
- `template/no-written-out-paths` (ESLint) fails on a path in a page.
