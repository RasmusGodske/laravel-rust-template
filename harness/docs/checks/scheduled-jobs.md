---
description: "The scheduled-jobs check (R32): every scheduled job (src/schedule.rs, a workflow with a schedule) is in scheduled-jobs.json as watched or not worth watching with a reason, a job in Rust names the command that runs it by hand, and nothing there runs nowhere."
---

# scheduled-jobs (R32)

**The build fails when:** every scheduled job (src/schedule.rs, a workflow with a schedule) is in scheduled-jobs.json as watched or not worth watching with a reason, a job in Rust names the command that runs it by hand, and nothing there runs nowhere.

## Why

A job that never runs raises no error. Each scheduled job is either watched (it checks in on every run and a missing check-in alerts) or written down as not worth watching, with the reason.

## How to fix

add the job to scheduled-jobs.json with `watched` and a `why` (for a watched job, the monitor alerts when its check-in is missing) and, for a job in Rust, the `command` that runs it by hand (`#[command("module:name")]`); or remove the entry of a job that no longer exists.

## Where it lives

`harness/checks/scheduled-jobs.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs scheduled-jobs`.
