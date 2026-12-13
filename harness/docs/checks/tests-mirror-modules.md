---
description: "The tests-mirror-modules check (R24): integration tests live in one binary under tests/modules, in the tree of src/modules, every test file is declared so it runs, and every page has a smoke test, and a browser test sits in the folder of its page, under its module, or is a flow in tests/browser."
---

# tests-mirror-modules (R24)

**The build fails when:** integration tests live in one binary under tests/modules, in the tree of src/modules, every test file is declared so it runs, and every page has a smoke test, and a browser test sits in the folder of its page, under its module, or is a flow in tests/browser.

## Why

A test is found by the module it tests. One tree that mirrors src/modules, nested modules included, means nobody searches, and one test binary links once instead of once per file. A test file nothing declares never runs, so that fails too.

## How to fix

put the test file in the folder of the module it tests (`tests/modules/<module>/`, nested modules as `modules/<module>/`), and declare it with `mod <name>;` in that folder`s mod.rs; the tests of a page are in `tests/modules/<module>/browser/pages/<Page>/` (its smoke test is `smoke.spec.ts`), a click-through across pages is `tests/browser/<flow>.spec.ts`.

## Where it lives

`harness/checks/tests-mirror-modules.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs tests-mirror-modules`.
