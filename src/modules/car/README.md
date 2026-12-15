---
description: The sample module. Cars with a name, a make and a model year, listed, shown, created and changed. It exercises every rule the template enforces.
level: feature
depends_on:
  - module: identity/actor
    reason: Every action receives an Actor, defined there.
  - module: activity
    reason: Creating and changing a car writes an entry, in the same transaction.
  - crate: inventory
    reason: The module registers who may see its cars' entries.
  - module: identity/user
    reason: Removing a car is for admins, which the user module answers.
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - module: mcp
    reason: Its MCP tools find out who is calling through the mcp module.
  - crate: laravel_mcp
    reason: The tools implement the framework MCP support's Tool trait.
  - module: web_shell/breadcrumb
    reason: Its pages carry the breadcrumb trail type.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# Car

The module a new project copies from. Read it top to bottom to see how a module is shaped (the rules are in `docs/module-layout.md`).

- `public/` is the closed surface: the on-behalf services, data views, data and view types, and the handlers and tool set the routes tree mounts. Nothing else leaves the module.
- `models/` holds the `cars` table's row. It never leaves the module.
- `services/` has the base services, one per action, each added when something first needs it: `car_query_service`, `car_creation_service`, `car_update_service`, `car_deletion_service`. They do not care who asks; the writing ones take the actor only to record it, in the same transaction as the change.
- `services/on_behalf/` mirrors them where an actor acts. Each asks `authorization/car_policy` (`could_*` about the actor alone, `may_*` about the actor and one car) and then calls the base service. They return data, never page shapes.
- `data_views/` composes one page's view data from the on-behalf services and never looks at the actor; `views/` holds the page shapes.
- `data/` holds the input (`CarInput`), the results (`CarRow`) and the errors; `events/` the activity entries.
- `handlers/web/` has one handler per file, each one line; `handlers/mcp/` one tool per file, and its `mod.rs` is the module's tool set that `src/routes/mcp` mounts.

The matching frontend lives in `resources/js/domain-components/modules/car/` (pure pages, generated types) and `resources/js/connected-components/modules/car/` (the twins that talk to the server).

## Adding a field to Car

A field touches these places; `grep -rn model_year .` finds them all for an existing field:

1. a **migration** that `alter`s the table (`tx.schema().alter("cars", |table| { table.string("colour").default(""); })`: a column added to a table with rows needs a default; never drop one, retire it);
2. `models/car.rs`, `data/` (`CarRow`, `CarFormValues`, `CarInput` with its validation), `services/car_update_service.rs` (the `changed` list of the activity entry);
3. the MCP tools in `handlers/mcp/` (schemas and `CarInput::from_tool_request`);
4. `database/seeders/mod.rs` and the Rust tests that build a `CarInput`;
5. `npm run types:generate`, then the pure pages, their fixtures and tests, and the connected `Form.vue`.

A new migration runs when the app starts (`npm run dev:start` again, or `cargo run -- migrate`); the seed does not re-run.
