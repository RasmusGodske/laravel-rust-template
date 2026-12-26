---
title: UX decisions
description: Whether a changed page or shared component does what the project's list of UX decisions says, and whether it made a choice that belongs on that list.
triggers: ["resources/js/domain-components/**/*.vue", "resources/js/connected-components/**/*.vue", "resources/js/stock-components/**/*.vue", "resources/js/stock-components/ux-decisions/**"]
---

# UX decisions

A script already checks that the list is whole and that a page names keys that exist. This lens asks what a script cannot: whether the page does what the answers it points to say, and whether it made a choice the next page will face too. The list is `resources/js/stock-components/ux-decisions/uxDecisions.ts`; a page points to it in a `UX decisions:` line in a comment beside its purpose.

## Points

1. For every key a changed page names, the page does what the answer for that key says, on a wide screen and on a phone (the answer is in the list: read it before judging). `decide-once.answer-is-followed`
2. A changed page names every key it rests on: where it opens a form, shows a list, an empty list, a confirmation, an action's outcome, an action it cannot offer, its own actions, a word for making something. `decide-once.page-points-to-its-decisions`
3. The situation a page names is the one that is true: a list that can grow past about ten things is not `stays-small`; a form of more than three fields is not `small`. `decide-once.one-situation-fits`
4. A page made a choice that the next page will face too (where a form opens, how an empty list reads, what is asked before something is removed, how an outcome is shown, what making something is called) and did not add it to the list first, or differs from an answer on the list. `decide-once.shared-choice-is-a-question`
5. A change to an answer or a situation on the list says which pages rest on it (`npm run ux-decisions -- <key>`) and changes them, or puts them on `harness/ux-decisions/old-files.json`, which only gets shorter. `decide-once.list-changes-first`
6. A shared component that is an answer takes the typed `uxDecision` of only the situations it answers; one that is not is not used for them. `decide-once.answer-is-followed`
7. No page is allowed an exception to an answer: a page that does not fit changes the list first. `decide-once.no-exceptions`
8. The pictures of the changed page, on a wide screen and on a phone, show what each answer says for that screen (the rows and not a cut-off table on a phone, a dialog that fills the screen on a phone, a toast in the window's corner clear of the page's controls); a page whose picture shows something else does not follow its key: a list that can grow drawn on a phone as a table with a clipped or missing column fails this point however its code reads (the cases it is tested on are in `review/fixtures/ux-lens`). `decide-once.answer-is-followed`
