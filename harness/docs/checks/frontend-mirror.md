---
description: "The frontend-mirror check (R1): every frontend module folder has a backend module at the same path, nested modules (`modules/<name>`) included."
---

# frontend-mirror (R1)

**The build fails when:** every frontend module folder has a backend module at the same path, nested modules (`modules/<name>`) included.

## Why

The frontend tree mirrors the backend tree by path, nested modules included, so the files for one feature are always found at the same place on both sides.

## How to fix

rename the folder to match its module under src/modules (a nested one sits in `modules/<name>` on both sides), or add the backend module it belongs to.

## Where it lives

`harness/checks/frontend-mirror.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs frontend-mirror`.
