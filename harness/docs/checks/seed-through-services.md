---
description: "The seed-through-services check (R19): the seed writes through the modules` services only, never to tables directly."
---

# seed-through-services (R19)

**The build fails when:** the seed writes through the modules` services only, never to tables directly.

## Why

A seed that writes tables directly makes data the app could never make: an admin without the rules, activity that never happened. Going through the services keeps the sample honest.

## How to fix

call the module`s on-behalf service (or registration) as an admin actor, so the seed obeys the rules the app does.

## Where it lives

`harness/checks/seed-through-services.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs seed-through-services`.
