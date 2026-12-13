---
description: "The docs check (R1): every doc is reachable from the root README, has frontmatter, and every link in it resolves."
---

# docs (R1)

**The build fails when:** every doc is reachable from the root README, has frontmatter, and every link in it resolves.

## Why

A doc nobody can reach is a doc nobody reads. Every doc is linked from the root README, carries a description, and has no dead links.

## How to fix

link the doc from a page that is reachable from README.md, add a `description` to its frontmatter, and fix or remove broken links.

## Where it lives

`harness/checks/docs.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs docs`.
