---
description: "The restore-drills check (R36): a project that runs in production (restore-drills.json says so) has tried a restore within the interval it states: the last recorded drill is not older than `interval_days`."
---

# restore-drills (R36)

**The build fails when:** a project that runs in production (restore-drills.json says so) has tried a restore within the interval it states: the last recorded drill is not older than `interval_days`.

## Why

A backup nobody has restored is a hope. A restore tried on a schedule, and written down, is the only proof that the copy works and that the people know the steps; the date of the last try keeps the schedule honest.

## How to fix

try a restore as docs/deploy.md describes, then add a drill (date, who, result) to restore-drills.json.

## Where it lives

`harness/checks/restore-drills.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs restore-drills`.
