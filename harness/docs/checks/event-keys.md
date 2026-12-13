---
description: "The event-keys check (R12): an activity event key is declared once, starts with the name of the module that declares it, and the activity module imports no other module."
---

# event-keys (R12)

**The build fails when:** an activity event key is declared once, starts with the name of the module that declares it, and the activity module imports no other module.

## Why

An event key is the stable name other tools read. Declared once, in its own module, and the activity module knows none of them.

## How to fix

rename the key (`<module>.<what_happened>`) so it is declared once, in its own module`s activity.rs.

## Where it lives

`harness/checks/event-keys.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs event-keys`.
