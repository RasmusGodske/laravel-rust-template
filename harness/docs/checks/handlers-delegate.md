---
description: "The handlers-delegate check (R6): a handler is a one-liner: it takes the actor and calls a data view or an on-behalf service, and never writes, queries, reads a model or asks a policy itself."
---

# handlers-delegate (R6)

**The build fails when:** a handler is a one-liner: it takes the actor and calls a data view or an on-behalf service, and never writes, queries, reads a model or asks a policy itself.

## Why

A handler that queries or writes itself is a second place where the rules have to be remembered. A one-liner over a data view or an on-behalf service means access, validation and activity work the same for the page, the API and the tools.

## How to fix

move the write into the entity`s base service, the read into its query service, and call the on-behalf service or data view from the handler.

## Where it lives

`harness/checks/handlers-delegate.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs handlers-delegate`.
