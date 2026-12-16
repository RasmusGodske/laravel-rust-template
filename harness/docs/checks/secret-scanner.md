---
description: "The secret-scanner check (R30): the pipeline runs a secret scanner on every pull request and push, and every allowlist entry of its config says why."
---

# secret-scanner (R30)

**The build fails when:** `.github/workflows/ci.yml` does not run on pull requests and pushes or has no `security-tools.sh gitleaks` step, or `.gitleaks.toml` has an allowlist entry without a comment above it.

## Why

A scanner is the safety net for a secret that landed in code anyway. It runs on every change, so one cannot reach main unseen; every exception in its config says why, so none is a silent hole.

## How to fix

Restore the step, or write the reason above the allowlist entry.

## Where it lives

`harness/checks/secret-scanner.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs secret-scanner`.
