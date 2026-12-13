---
description: "The model-in-view check (R3): only view structs reach the frontend: a model never appears in a page, shared props, exported struct or JSON response."
---

# model-in-view (R3)

**The build fails when:** only view structs reach the frontend: a model never appears in a page, shared props, exported struct or JSON response.

## Why

A model carries columns the page was never meant to see. A view struct, named for the view, is built from the model inside the module, so what leaves the module is exactly what was decided.

## How to fix

build a view struct named for the view (CarIndexViewData) from the model inside the module, and send that.

## Where it lives

`harness/checks/model-in-view.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs model-in-view`.
