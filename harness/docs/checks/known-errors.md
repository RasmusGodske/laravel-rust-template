---
description: "The known-errors check (R29): every known error (known-errors.json) says what it matches, why it is left, who acts and until when, and once the date has passed the build fails and the error alerts again."
---

# known-errors (R29)

**The build fails when:** every known error (known-errors.json) says what it matches, why it is left, who acts and until when, and once the date has passed the build fails and the error alerts again.

## Why

An error that is left on purpose is a promise: a reason says why, a person is named, and an end date makes it alert again on its own, so a muted error never stays muted forever.

## How to fix

fix the error and remove its entry, or renew it with a new reason and a later `until` date (YYYY-MM-DD).

## Where it lives

`harness/checks/known-errors.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs known-errors`.
