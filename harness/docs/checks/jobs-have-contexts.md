---
description: "The jobs-have-contexts check (R17): every job carries a job context, jobs are queued and scheduled only through the context-taking functions, every timer is listed in the schedule file, and no system actor is invented for work nobody triggered."
---

# jobs-have-contexts (R17)

**The build fails when:** every job carries a job context, jobs are queued and scheduled only through the context-taking functions, every timer is listed in the schedule file, and no system actor is invented for work nobody triggered.

## Why

A job that does not say who started it leaves no trace of who or what caused a background change. Requiring a context means a job started by a person acts as them, one the schedule runs says so in the log and in the activity entry, nobody is invented for the second case, and every timer is in one file.

## How to fix

implement `ContextJob` for the job (it holds a `JobContext`), queue it with `jobs::dispatch`, and register it in `src/schedule.rs` with `schedule.scheduled_job(..)`.

## Where it lives

`harness/checks/jobs-have-contexts.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs jobs-have-contexts`.
