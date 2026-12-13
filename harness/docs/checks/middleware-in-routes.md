---
description: "The middleware-in-routes check (R14): a module may define middleware (in `middleware/`) but never applies it: `.middleware(`, `.append(`/`.prepend(` of middleware, `with_middleware(`, `middleware.web(` and `Throttle::` attachments appear only under `src/routes/`, and `src/app.rs` only calls `routes::middleware`."
---

# middleware-in-routes (R14)

**The build fails when:** a module may define middleware (in `middleware/`) but never applies it: `.middleware(`, `.append(`/`.prepend(` of middleware, `with_middleware(`, `middleware.web(` and `Throttle::` attachments appear only under `src/routes/`, and `src/app.rs` only calls `routes::middleware`.

## Why

Middleware applied from a module hides which space a request passes through: reading a route file would no longer show the rules of its space. A module defines the middleware it owns; the routes tree is the one place that attaches it, so reading a barrel shows every rule of a space.

## How to fix

define the middleware in the module`s `middleware/` folder and publish it through `public/`; attach it in `src/routes/` (a group in a `mod.rs` or a route file), and keep `src/app.rs` to `.with_middleware(routes::middleware)`.

## Where it lives

`harness/checks/middleware-in-routes.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs middleware-in-routes`.
