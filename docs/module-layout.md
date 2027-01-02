---
description: The layout every module has, from the tree of modules down to the role folders, the routes tree, and the rules the checks enforce. Read before adding a module or a file.
---

# Module layout

Everything has one obvious place (the deletion, serving and naming tests, applied at every level). The checks in `harness/checks` enforce what is written here.

## The tree of modules

- A top-level module is something a person would name. Modules that only serve another one nest inside it, under its `modules/` folder (`identity/modules/user`).
- Technical support nobody would name as part of the product (the action check, type generation, the network guard, test helpers, secure defaults, job support, outbound mail) lives together in `support/`, apart from the domains. The litmus test: would a product user name it? If it needs a domain's words or data, it belongs inside that domain. If several domains use it without knowing any of them, it is support. Support never depends on a domain: a module under `support/` depends only on modules under `support/`, and the `support` group is level foundation (the `module-dependencies` check fails otherwise). `support/runtime/action_check` is the `ActionCheck` module every authorization answer uses.
- Every module, nested or not, has `README.md` (frontmatter: `description`, `level`, `depends_on`) and `mod.rs`. The level and dependency checks apply to each nested module on its own, by its full path (`identity/user`).

## Role folders, no exceptions

A folder exists as soon as it holds one file. Files in a folder carry its suffix; one public type per file, named after the file.

| Folder | Holds | File names |
| --- | --- | --- |
| `handlers/{web,api,webhooks,mcp}/` | entry points: one handler per file (mcp: one tool per file, and its `mod.rs` is the module's tool set) | the handler's name |
| `services/` | base services, one per action and entity that something calls, and the module's authorization service | `<entity>_query_service`, `<entity>_creation_service`, `<entity>_update_service`, `<entity>_deletion_service`, `<module>_authorization_service`; others end in `_service` |
| `services/on_behalf/` | mirrors the base services where an actor performs the action; checks the policy, calls the base service, never queries or writes itself, returns data | `<entity>_<action>_on_behalf_service` |
| `models/` | database rows; never leave the module | the model's name |
| `data/` | inputs, results, errors, value types (`CarInput` is not view data), and the module's one refusal-reason enum | the type's name; `<module>_refusal_reason` |
| `views/` | what the frontend page receives | `*_view_data` |
| `data_views/` | composes one page's view data from the on-behalf services | `*_data_view` |
| `events/`, `jobs/`, `commands/`, `middleware/`, `config/` | what their names say | the type's name |
| `public/` | the only thing other modules import: `mod.rs` re-exports, plus the handlers for the routes tree | |
| `translations/` | the module's own text, one Fluent file per language (`en.ftl` is the source, then `da.ftl`, ...); keys start with the module's path; the only folder of data files, not code | `<language>.ftl` |
| `modules/` | nested modules | |

Nothing else sits in a module: no loose `.rs` file except `mod.rs`, no other folder. How the files are kept complete and read by both sides: [translations](translations.md).

### Visibility

- Everything inside a module is `pub(in crate::modules::<path>)` (or narrower). Plain `pub` appears only on an item that `public/` names, and the module's `mod.rs` re-exports `public::*`, so other modules write `crate::modules::car::CarRow`.
- Other modules import a module only through its root or `public::`, never `services::`, `models::`, and so on. The routes tree reaches handlers through `<module>::public::handlers::<kind>::<handler>`.

## Services

Per entity up to four base services, one per action (query, creation, update, deletion). Each is added when its first caller needs it, never ahead of it: no empty stubs, and no check that every entity has all four. They do not care who asks (a writing one takes the actor only to record it in the activity log). Purpose-specific services stack on them and end in the same base service. `services/on_behalf/` mirrors them only where an actor acts: it asks the module's authorization service, combines the answer with the action's own `can_` rule, and calls the base service. On-behalf services return data (or an `ActionCheck`), not page shapes; a data view composes the page's view data from them and never looks at the actor.

## Authorization

Each module's authorization service, `services/<module>_authorization_service.rs` (struct `<Module>AuthorizationService`), is the one place that decides who may do what. Its functions return an `ActionCheck` (from `support/runtime/action_check`): allowed, or a refusal with a stable key and a readable message. The scope is in the name:

- `may_<verb>_any_<thing>(actor)`: may this actor ever do it? Used for menus, buttons and listing MCP tools (`should_register`).
- `may_<verb>_this_<thing>(actor, &thing)`: may they do it to this record? Used at call time and for a disabled button.

An authorization service never returns a `bool`, never uses `could_*` or `can_*` names, and never looks at sign-in (signed in, anonymous, system): whether anyone is signed in is the route group's job. Only on-behalf services and MCP tools ask it; base services and data views never do.

Rules about the thing itself, whoever asks (a car from before 1900 is protected), are `can_<action>(&thing) -> ActionCheck` in the base action service (`*_creation_service`, `*_update_service`, `*_deletion_service`). The action calls its own `Self::can_<action>` first, so no caller, a job included, can skip it. The on-behalf service returns an `ActionCheck` that combines authorization and the `can_` rule with `ActionCheck::first_refusal`.

Every refusal reason of a module is one enum, `<Module>RefusalReason` in `data/<module>_refusal_reason.rs`, implementing `RefusalReason`; a module with an authorization service has exactly that one.

A proof that a check was made cannot be forged. When a later step must be able to say "the access check was passed" (a type a function takes to show it), give the type a field only the module that makes the check can write: `pub(in crate::path::to::module) _sealed: std::marker::PhantomData<()>`. `#[non_exhaustive]` only seals a type against other crates, not against other modules, and a `()` field fails `clippy::manual_non_exhaustive`. `tests/modules/support/modules/testing/compile_fail/forge_a_proof_of_a_check.rs` shows the shape and that building one from outside does not compile.

View data carries the answer as `<action>_check: ActionCheck`, never a `can_*: bool`. The frontend hides the control on a refusal of an "any" check and shows it disabled, with the refusal's message as tooltip, on a refusal of a "this" check.

## Middleware

A module may define middleware, in its `middleware/` folder, and publish it through `public/`. It never applies it: attaching (`.middleware(`, `with_middleware(`, `middleware.web(`, appending to a middleware list, `Throttle::` attachments) happens only in `src/routes/`, where a barrel or a route file sets it once. `src/app.rs` only calls `routes::middleware`. The `middleware-in-routes` check enforces it.

## The routes tree

`src/routes/{web,api,webhooks,mcp}/`. A folder's `mod.rs` is the barrel and sets groups, prefixes and middleware once. Beside it one file per domain lists its routes and points at handlers in the modules. The phone has no kind of its own: its pages are web pages, in `web/mobile/`. Web mirrors the URL tree ([paths](paths.md)): `public.rs` and `dev.rs`, and a folder per area and protection segment, `auth/`, `app/`, `adm/` and `mobile/{auth,app}/`, each barrel setting its prefix and middleware once; `mcp/` mounts each module's tool set by hand into one MCP server, which lists only the tools the actor could ever use. A route file in `web/` points only at `handlers::web`, `api/` at `handlers::api`, and so on.
