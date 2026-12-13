---
description: "The review-lenses check (R21): every review lens has triggers and numbered points, and REVIEW.md names every lens."
---

# review-lenses (R21)

**The build fails when:** every review lens has triggers and numbered points, and REVIEW.md names every lens.

## Why

A reviewer is only as steady as its checklist. A lens with no triggers never runs or always runs; a lens with no numbered points has nothing a reviewer can answer.

## How to fix

give the lens file `triggers` (globs) in its frontmatter and a `## Points` section with a numbered list; link it from REVIEW.md.

## Where it lives

`harness/checks/review-lenses.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs review-lenses`.
