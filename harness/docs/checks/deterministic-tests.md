---
description: "The deterministic-tests check (R8): code reads the time only through `laravel::now()`, and nothing reads the system clock, uses unseeded randomness or really sleeps."
---

# deterministic-tests (R8)

**The build fails when:** code reads the time only through `laravel::now()`, and nothing reads the system clock, uses unseeded randomness or really sleeps.

## Why

A test that reads the clock, rolls unseeded dice or sleeps fails sometimes and nobody can say why. Time is `laravel::now()`, which a test can move.

## How to fix

read the time with `laravel::now()` and move it in a test with `app.travel(..)`; take a seeded generator; never sleep.

## Where it lives

`harness/checks/deterministic-tests.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs deterministic-tests`.
