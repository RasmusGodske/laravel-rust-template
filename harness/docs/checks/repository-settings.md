---
description: "The repository-settings check (R28): every check the repository requires on its default branch (.github/repository-settings.json) is a job that a workflow has, by that name."
---

# repository-settings (R28)

**The build fails when:** every check the repository requires on its default branch (.github/repository-settings.json) is a job that a workflow has, by that name.

## Why

The checks a repository requires before a change reaches its default branch are written once, in a file the setup script reads. A name that no workflow job has can never pass, so every change would be blocked (or, if the name is dropped to unblock it, nothing is required). The check keeps the file and the workflows in step.

## How to fix

rename the required check in .github/repository-settings.json to the job `name:` it means, or give the workflow the job; then run scripts/setup-repository.sh again.

## Where it lives

`harness/checks/repository-settings.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs repository-settings`.
