---
description: "The recipes check (R27): the template has a semantic version that the changelog and `template-origin.json` agree on, and every recipe is complete: README with its version, needs, conflicts, tools and human steps, steps, tests and a changelog that agrees, listed in the recipes index."
---

# recipes (R27)

**The build fails when:** the template has a semantic version that the changelog and `template-origin.json` agree on, and every recipe is complete: README with its version, needs, conflicts, tools and human steps, steps, tests and a changelog that agrees, listed in the recipes index.

## Why

Projects built on the template take extras and later changes only by choice, and an agent applies them from what the template says. A version that disagrees with its changelog, or a recipe with no steps, tests or changelog, sends the agent the wrong way, so the recipe folder and the version records are kept consistent.

## How to fix

keep the top entry of CHANGELOG.md equal to `template.version` in template-origin.json, and give each `recipes/<name>/` a README with front matter, steps.md, a tests/ folder with a test and a CHANGELOG.md whose newest entry is the README`s version.

## Where it lives

`harness/checks/recipes.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs recipes`.
