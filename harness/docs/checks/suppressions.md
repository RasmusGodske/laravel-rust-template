---
description: "The suppressions check (R10): every suppression carries a reason, and the suppression lists only shrink."
---

# suppressions (R10)

**The build fails when:** every suppression carries a reason, and the suppression lists only shrink.

## Why

A silenced warning with no reason is a decision nobody can review. Every suppression says why, and the lists of them only shrink.

## How to fix

write the reason (`reason = "..."`, `-- reason`), or remove the suppression and fix the cause; never raise a count in suppressions.json.

## Where it lives

`harness/checks/suppressions.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs suppressions`.
