---
description: "The no-handwritten-backend-types check (R23): no hand-written TypeScript type, interface or enum has the name of a Rust struct or enum sent to the frontend."
---

# no-handwritten-backend-types (R23)

**The build fails when:** no hand-written TypeScript type, interface or enum has the name of a Rust struct or enum sent to the frontend.

## Why

A type written twice, once in Rust and once in TypeScript, drifts the first time someone changes one of them. The frontend gets every struct and enum from the Rust definition, so there is one place to change it and the type check fails where the frontend has to follow.

## How to fix

delete the hand-written copy and import the generated type from the generated/ folder of its module (`npm run types:generate`).

## Where it lives

`harness/checks/no-handwritten-backend-types.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs no-handwritten-backend-types`.
