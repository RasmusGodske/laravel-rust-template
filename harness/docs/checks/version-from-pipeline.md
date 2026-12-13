---
description: "The version-from-pipeline check (R26): the version of a build is set by the release pipeline and compiled into the binary, and the app has a version endpoint."
---

# version-from-pipeline (R26)

**The build fails when:** the version of a build is set by the release pipeline and compiled into the binary, and the app has a version endpoint.

## Why

A version typed by hand drifts from the code: two builds say the same number, or the number says nothing. When the pipeline sets it, the binary carries it and a tag leads back to the commit, the number a running app reports is the number of its code.

## How to fix

keep `build.rs` reading APP_VERSION, the Dockerfile taking it as an ARG, the release workflow passing it, and the version route mounted.

## Where it lives

`harness/checks/version-from-pipeline.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs version-from-pipeline`.
