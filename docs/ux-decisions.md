---
description: The list of UX decisions, how a page points to the ones it rests on, how to change an answer or add a question, and what keeps it whole.
---

# UX decisions

A choice about what a person sees or does that more than one page will face (where a form opens, how an empty list reads, what is asked before something is removed, how an outcome is shown) is made once, written on one list and followed by every page. The list is
[`resources/js/stock-components/ux-decisions/uxDecisions.ts`](../resources/js/stock-components/ux-decisions/uxDecisions.ts).
**It is a starting list that a project is meant to change.**

- **A question** says what it decides, what it covers and what it does not. **A situation** is the case you are in (not the one you would like): the list may grow past about ten things, the form has more than three fields. **Each situation has an answer for every screen** (`wide`, `phone`); a missing answer does not compile.
- **A key** is `<question>.<situation>`, for example `form-placement.small`, or with `@phone` for something made for one screen only. It never names the answer, is never renamed and is never used again for something else: a key that is no longer needed goes into `retiredKeys`.
- **A page points to its decisions** in a `UX decisions:` line in a comment beside its purpose: `UX decisions: collection-display.can-grow, empty-display.nothing-matches`, or `UX decisions: none needed`. `npm run ux-decisions -- <key>` prints every page and component that rests on a key.
- **A shared component that is an answer** takes a typed `uxDecision` that accepts only the situations it answers (`TablePanel`, `ActionMenu`, `EmptyState`, `ConfirmDialog`, `Toast`, `SmallListCard`, `FormDialog`). When an answer changes so that a component is no longer the answer, every use of it fails to compile until it is changed.

## To change an answer

Change it in the list, and only there. Then `npm run ux-decisions -- <key>` says which pages rest on it; change them, or put them on `harness/ux-decisions/old-files.json`, which may only get shorter. No page is allowed an exception: a page that does not fit changes the list first (a new situation, another limit, another answer).

## To add a question

When the first page meets a choice the next page will face too, add it before the page is built: the description (what it covers, what it does not), the situations (few: with eight, choosing the right one is a judgement again) and an answer for each screen. Then `npm run ux-decisions:keys`.

## What keeps it whole

The check [ux-decisions](../harness/docs/checks/ux-decisions.md) reads the list and the pages; the typed prop is checked by `vue-tsc`; the review lens [UX decisions](../review/lenses/ux-decisions.md) asks what neither can see: whether the page does what the answers say, and whether it made a choice that belongs on the list.

The first pass that held pages to the list, with its pictures: [the first UX decisions, 24 Dec 2026](ux/2026-12-24-first-ux-decisions/README.md).
