---
description: "The module-dependencies check (R1): a module, nested ones each on their own, uses only the modules (by full path, `identity/user`) and crates its README declares, declares nothing it does not use, and depends only downwards through the levels, and a `support/` module never depends on a module outside `support/`."
---

# module-dependencies (R1)

**The build fails when:** a module, nested ones each on their own, uses only the modules (by full path, `identity/user`) and crates its README declares, declares nothing it does not use, and depends only downwards through the levels, and a `support/` module never depends on a module outside `support/`.

## Why

Dependencies that are declared with a reason stay few and deliberate. Each module, nested ones included, is checked on its own by its full path, so a child cannot lean on its parent or siblings unseen. The check reads the Rust files without booting anything, so it runs in a second. A cycle means two modules are really one. Support stays under the domains: a module in `support/` serves several domains without knowing any, so it never depends on one; the moment it needs a domain's words or data it belongs inside that domain.

## How to fix

add the dependency to depends_on in the module README with a reason, naming the module by its full path (or stop using it); dependencies must not form a cycle.

## Where it lives

`harness/checks/module-dependencies.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs module-dependencies`.
