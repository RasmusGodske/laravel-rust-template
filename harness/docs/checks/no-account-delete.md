---
description: "The no-account-delete check (R11): no delete of a user or service account row exists: disabling and erasing are the only ways out."
---

# no-account-delete (R11)

**The build fails when:** no delete of a user or service account row exists: disabling and erasing are the only ways out.

## Why

An account that is deleted takes its history with it. Disabling can be undone; erasing keeps the id so logs still resolve.

## How to fix

disable the account (it can be undone) or erase the user (name and email replaced); never delete the row.

## Where it lives

`harness/checks/no-account-delete.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs no-account-delete`.
