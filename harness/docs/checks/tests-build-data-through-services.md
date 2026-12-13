---
description: "The tests-build-data-through-services check (R20): a test builds a module's data through that module`s creation services or a fixture it offers, never through its models, factories or its tables."
---

# tests-build-data-through-services (R20)

**The build fails when:** a test builds a module's data through that module`s creation services or a fixture it offers, never through its models, factories or its tables.

## Why

A test that writes another module's rows directly bypasses the validation, defaults, derived fields and events its services hold, so it runs against data the product could never have produced. Building through the creation services builds data the product can really hold, and tests those services as a side effect.

## How to fix

call the module`s on-behalf service (or its `testing` fixture, such as `user_with_password`); if it offers neither, add one to its public surface.

## Where it lives

`harness/checks/tests-build-data-through-services.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs tests-build-data-through-services`.
