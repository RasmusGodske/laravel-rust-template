---
description: "The generated-in-module check (R2): generated TypeScript sits in the module it comes from, and the Rust types it comes from are named after that module."
---

# generated-in-module (R2)

**The build fails when:** generated TypeScript sits in the module it comes from, and the Rust types it comes from are named after that module.

## Why

Generated types sit beside the module they come from, nested modules included, so one module's types change in one folder. A type is named after its module so the generator knows where it belongs.

## How to fix

run `npm run types:generate`; name a type the frontend receives after its module (Car...), and never write generated files by hand or elsewhere.

## Where it lives

`harness/checks/generated-in-module.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs generated-in-module`.
