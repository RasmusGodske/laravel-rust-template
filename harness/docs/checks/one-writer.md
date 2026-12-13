---
description: "The one-writer check (R6): a table is written only in a `*_creation_service`, `*_update_service` or `*_deletion_service` file of the module that owns it, an on-behalf service never queries or writes itself, and model hooks never do work."
---

# one-writer (R6)

**The build fails when:** a table is written only in a `*_creation_service`, `*_update_service` or `*_deletion_service` file of the module that owns it, an on-behalf service never queries or writes itself, and model hooks never do work.

## Why

A table written from many places breaks its rules in some of them. Writes only in the creation, update and deletion service of the entity mean one place to read, test and change; an on-behalf service that queries or writes itself is a second place where the rules have to be remembered; model hooks hide work where nobody looks.

## How to fix

put the write in the entity`s base service (`services/<entity>_creation_service.rs`, `_update_service`, `_deletion_service`) and call that from the on-behalf service; remove the model hook.

## Where it lives

`harness/checks/one-writer.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs one-writer`.
