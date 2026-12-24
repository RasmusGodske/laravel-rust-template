---
description: "The ux-decisions check (R40): the list of UX decisions is complete, every page says which of them it rests on, and the pages that do not yet are on a list that only gets shorter."
---

# ux-decisions (R40)

**The build fails when:** a question on the list has no description of what it decides, covers or does not cover; a situation has no `when` or no answer for one of the screens; a key names its own answer; a key there has ever been is gone from the list without being retired (or is retired and also live); a new key is not written to `harness/ux-decisions/keys.json`; a page or dialog (`*PurePage.vue`, `*Dialog.vue`) has no `UX decisions:` line in a comment (beside its purpose) and is not on `harness/ux-decisions/old-files.json`; a page names a key that is not on the list; a page that says its keys is still on the old list (the list only gets shorter); a shared component is given a key that is not on the list as an attribute.

## Why

A choice that more than one page will face (where a form opens, how an empty list reads, what a person is asked before something is deleted) is made once, written down and followed everywhere. Without the list each builder chooses something sensible and nobody chooses for the service; later nobody can tell which pages a changed answer touches, because no page says it made the choice. The check keeps the list whole and makes every page say what it rests on, so a change to an answer finds its own places: `npm run ux-decisions -- <key>` prints them.

The list is in `resources/js/stock-components/ux-decisions/uxDecisions.ts`. It is a starting list, and a project is meant to change it (a question added when the first page meets a choice the next will face, an answer changed there and nowhere else). A shared component that is an answer takes a typed `uxDecision` and compiles only for the situations it answers.

## How to fix

Add `UX decisions: <key>, <key>` (or `UX decisions: none needed`) in a comment of the page, beside its purpose; fix the list; retire a key in `retiredKeys` instead of deleting it; after adding a key run `npm run ux-decisions:keys`. When a page on `old-files.json` is brought to the list, take it off.

## Where it lives

`harness/checks/ux-decisions.mjs`, with `harness/lib/ux-decisions.mjs` and `harness/ux-decisions/find.mjs`. Its test, `harness/checks/checks.test.mjs`, holds fixtures that break the rule and show this check catching it.
Run it alone with `node harness/checks/run.mjs ux-decisions`.
