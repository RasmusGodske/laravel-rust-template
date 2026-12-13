---
description: "The workflow-actions check (R22): workflows use only actions published by GitHub, because an organisation may allow nothing else."
---

# workflow-actions (R22)

**The build fails when:** workflows use only actions published by GitHub, because an organisation may allow nothing else.

## Why

An organisation can allow only the actions GitHub publishes. A workflow that uses any other action does not fail a job, it fails to start, with no log to read. Tools are installed in a run step instead.

## How to fix

replace the third-party action with a `run` step that installs or calls the tool.

## Where it lives

`harness/checks/workflow-actions.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs workflow-actions`.
