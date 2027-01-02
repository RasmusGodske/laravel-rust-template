---
description: "The pinned-dependencies check (R25): a dependency is pinned to one exact version: an image by digest, a pipeline step by commit, an npm package by exact version, a downloaded tool by checksum."
---

# pinned-dependencies (R25)

**The build fails when:** a dependency is pinned to one exact version: an image by digest, a pipeline step by commit, an npm package by exact version, a downloaded tool by checksum.

## Why

A name that can move (a tag, a range) lets different bytes run today than yesterday, and lets a poisoned release in unseen. A digest, a commit or one exact version means a change is a pull request someone reads.

## How to fix

write the digest (`image@sha256:..`) or the commit (`uses: owner/action@<40 hex> # vX.Y.Z`) and let Renovate move it; write `1.2.3` in package.json, not `^1.2.3`; download a tool to a file and check its pinned checksum before using it (`harness/ci/security-tools.sh`).

## Where it lives

`harness/checks/pinned-dependencies.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs pinned-dependencies`.
