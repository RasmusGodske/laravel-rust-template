---
description: "The dependency-records check (R23): every direct dependency has a record in `dependencies.json` of why it is there and that it was checked, and every record is a real dependency."
---

# dependency-records (R23)

**The build fails when:** every direct dependency has a record in `dependencies.json` of why it is there and that it was checked, and every record is a real dependency.

## Why

A dependency nobody remembers choosing is one nobody watches. A record of why it is there and what was checked before it came in means the next person can tell whether it still earns its place, and a record with no dependency behind it, or the other way round, shows the list has drifted.

## How to fix

add the dependency to `dependencies.json` with why it is needed and what was checked (licence, advisories, who maintains it), or delete the record of one that is gone.

## Where it lives

`harness/checks/dependency-records.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs dependency-records`.
