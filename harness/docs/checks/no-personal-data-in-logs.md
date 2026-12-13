---
description: "The no-personal-data-in-logs check (R11): no log, audit or history table has a name, email or phone column, and no log line carries a token, password, email or name field."
---

# no-personal-data-in-logs (R11)

**The build fails when:** no log, audit or history table has a name, email or phone column, and no log line carries a token, password, email or name field.

## Why

Logs and audit tables outlive the people in them. They point at an actor by id; the name and email live in one place, where erasure can reach them.

## How to fix

point at an actor by id instead of copying personal data; log ids, never values.

## Where it lives

`harness/checks/no-personal-data-in-logs.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs no-personal-data-in-logs`.
