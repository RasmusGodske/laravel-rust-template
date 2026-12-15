---
description: "The personal-data-register check (R33): every place in the personal data register says what, why, for how long and what happens at the end, and has a step in both the deletion plan and the export plan, and no step is for a place that is not there."
---

# personal-data-register (R33)

**The build fails when:** a place in `personal-data-register.json` lacks its what, purpose, retention or end, has no step in `docs/deletion-plan.md` or `docs/export-plan.md`, or a step names a place the register does not have; or there is no backups entry.

## Why

Data kept without a written purpose and end is data kept by habit. One keyed entry for each place personal data lives, and a step for each in the plans that answer a deletion request and an access request, means nobody has to remember where a person is; the plans and the register are compared both ways so neither drifts.

## How to fix

add the missing entry to `personal-data-register.json` or the missing step (a `## `key`` heading) to the plan; remove a step whose place is gone. The columns are kept true by a Rust test (`tests/modules/support/personal_data.rs`), not by this check. See [personal data](../../../docs/personal-data.md).

## Where it lives

`harness/checks/personal-data-register.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs personal-data-register`.
