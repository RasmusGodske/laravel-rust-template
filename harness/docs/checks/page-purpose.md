---
description: "The page-purpose check (R37): every page (`*PurePage.vue` under domain-components) opens with a comment that says who comes, the one job and the reasons in order, and says what a modal on it is for."
---

# page-purpose (R37)

**The build fails when:** every page (`*PurePage.vue` under domain-components) opens with a comment that says who comes, the one job and the reasons in order, and says what a modal on it is for.

## Why

A page built with no stated purpose gets everything its builder could show, and a reviewer has nothing to hold it against. Who comes, the one job and the reasons in order are written before the page is built and kept beside it, and the order decides what is easiest to find on it.

## How to fix

put a comment at the top of the page file: `Purpose:`, `Who:`, `Job:` and `Reasons, in order:` with a numbered line for each reason (and `Not here:` where a reader would expect something); a page that opens a modal also says `Modal:` and what the modal is for.

## Where it lives

`harness/checks/page-purpose.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs page-purpose`.
