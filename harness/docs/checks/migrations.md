---
description: "The migrations check (R9): migrations retire, never drop: no new migration drops a column or a table."
---

# migrations (R9)

**The build fails when:** migrations retire, never drop: no new migration drops a column or a table.

## Why

Dropping a column or table cannot be undone. Retiring (renaming with a `retired_` prefix) keeps the data and makes the change reversible.

## How to fix

rename the column or table with a `retired_` prefix and keep it; copy old values to a backup table before a migration rewrites or deletes rows.

## Where it lives

`harness/checks/migrations.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs migrations`.
