---
description: "The component-boundaries check (R4): pure components import no connected code, router, requests or stores; stock components know no domain; imports stop at a component folder."
---

# component-boundaries (R4)

**The build fails when:** pure components import no connected code, router, requests or stores; stock components know no domain; imports stop at a component folder.

## Why

A pure component takes props and emits events. Requests and navigation live in the connected twin, which makes every pure page testable with fixtures alone.

## How to fix

move the request, router or store use into the connected twin and pass the data in as props; import a component by its folder, never a file inside it.

## Where it lives

`harness/checks/component-boundaries.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs component-boundaries`.
