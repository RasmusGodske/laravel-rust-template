---
description: "The query-services-read-only check (R5): a query service (`*_query_service`, `*_query_on_behalf_service`) only reads: it never writes through a model or the query builder, and never calls a creation, update or deletion service (their `can_` rules are questions, not writes)."
---

# query-services-read-only (R5)

**The build fails when:** a query service (`*_query_service`, `*_query_on_behalf_service`) only reads: it never writes through a model or the query builder, and never calls a creation, update or deletion service (their `can_` rules are questions, not writes).

## Why

A service that reads and also writes cannot be named by what it provides, and a caller that only wants an answer changes something. Keeping the query services read-only means a read can be repeated, cached or called from a GET without a side effect, and every write is found in the creation, update and deletion services.

## How to fix

move the write into the entity`s creation, update or deletion service, and call that from the service that acts; a service that both reads and writes is two services.

## Where it lives

`harness/checks/query-services-read-only.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs query-services-read-only`.
