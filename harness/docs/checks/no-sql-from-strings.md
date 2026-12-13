---
description: "The no-sql-from-strings check (R14): SQL goes through the query builder only: none is assembled from strings with `format!` or concatenation."
---

# no-sql-from-strings (R14)

**The build fails when:** SQL goes through the query builder only: none is assembled from strings with `format!` or concatenation.

## Why

SQL built from strings is how injection happens. The query builder binds every value.

## How to fix

use the query builder (`Model::query().filter(..)`) or a bound parameter in `db::query!`, never a string you built.

## Where it lives

`harness/checks/no-sql-from-strings.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs no-sql-from-strings`.
