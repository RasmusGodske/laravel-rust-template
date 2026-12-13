---
description: "The ambient-actor check (R6): nothing below the handler looks up the signed-in user: the actor is passed in."
---

# ambient-actor (R6)

**The build fails when:** nothing below the handler looks up the signed-in user: the actor is passed in.

## Why

Code that looks up the signed-in user for itself cannot run for a job, a token or a test. The actor is passed in, from the one place that builds it.

## How to fix

take an `Actor` parameter in the service and let the handler pass the one its extractor built.

## Where it lives

`harness/checks/ambient-actor.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs ambient-actor`.
