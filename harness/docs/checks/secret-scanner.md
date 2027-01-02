---
description: "The secret-scanner check (R30): the pipeline runs a secret scanner on every pull request and push, and every allowlist entry of its config says why."
---

# secret-scanner (R30)

**The build fails when:** the pipeline runs a secret scanner on every pull request and push, and every allowlist entry of its config says why.

## Why

A scanner is the safety net for a secret that landed in code anyway. It runs on every change, so one cannot reach main unseen; every exception in its config says why, so none is a silent hole.

## How to fix

restore the scan step in .github/workflows/ci.yml (`security-tools.sh gitleaks`) and give each allowlist entry in .gitleaks.toml a comment line naming its reason.

## Where it lives

`harness/checks/secret-scanner.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs secret-scanner`.
