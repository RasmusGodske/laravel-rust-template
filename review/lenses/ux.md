---
title: UX
description: "Whether a changed page, modal or shared component holds up against the UX principles: its purpose, grouping, every state, every action's answer, the mistakes it prevents, and sameness with the other pages."
triggers: ["resources/js/domain-components/**/*.vue", "resources/js/connected-components/**/*.vue", "resources/js/stock-components/**/*.vue", "docs/ux/**"]
---

# UX

What a script can count is already counted (the page has a purpose, a page uses a frame). This lens asks what a person sees and does. Look at the pictures of the changed page when the change carries them (`docs/ux/<date>-<name>/`, desktop and phone); a point that needs a picture and finds none is not followed.

## Points

1. A change to a page or a shared component carries a picture of each page it changed, at desktop and at phone width, and of each state it made or changed (empty, failed, crowded), under `docs/ux/`. `every-state-is-designed.listed`
2. The first reason in the page's purpose is what the eye lands on and needs no step; the second has a visible control of its own; the third is one step away; what serves no reason is not on the page. `page-purpose.prominence-follows-priority`
3. All the reasons in the purpose serve one job: no "and" in the job, no list that grows without limit and has actions of its own left inside another page. `page-purpose.one-job`
4. What belongs together is seen as one group at a glance (space, a container or a heading), and the gap between groups is larger than the gap inside one. `group-by-meaning.visible`
5. Every section has a plain name that says what is in it, with no "and", and not "General", "Other" or "More". `group-by-meaning.named`
6. Groups nest no more than two deep: no card in a card in a section. `group-by-meaning.shallow`
7. Each state the page can be in is designed: loading shows what is coming, not a blank area; and the page lists them so each can be reached for review. `every-state-is-designed.listed`
8. An empty view says which kind of empty it is (nothing yet, nothing matched, nothing arrived) and the next step from there. `every-state-is-designed.empty-explained`
9. Anything a person would expect to use and cannot says why, where it can be read on a phone; a control that is never for this person is left off. `every-state-is-designed.blocked-explained`
10. An error says in the person's words what did not happen and the next step; no code, no internal name, no text another service produced. `every-state-is-designed.errors-actionable`
11. The page holds with a very long value and with a thousand items: long text wraps or is shortened with the full value reachable, a list that can grow has pages, search or filters, and on a phone nothing is cut off. `every-state-is-designed.holds-at-the-edges`
12. An action that waits on the server shows it is running where it was started, and cannot be started twice. `every-action-answers.shows-running`
13. When an action ends, the person sees what happened where they did it, a failure included, and not again on reload. `every-action-answers.shows-outcome`
14. Every free-text field says what a valid value looks like (a hint or an example) before anything is typed. `mistakes-are-hard-to-make.shows-expected`
15. A field with a fixed set of answers is a choice, not a box to type in. `mistakes-are-hard-to-make.constrained`
16. A format is checked on the screen against the same rule the server keeps, when the person leaves the field. `mistakes-are-hard-to-make.checked-before-sending`
17. A field accepts the obvious variations of a valid value (spaces, a pasted address) as that value. `mistakes-are-hard-to-make.forgiving`
18. The effort to confirm an action grows with what it destroys and whether it can be undone, and the confirmation names the consequences. `mistakes-are-hard-to-make.friction-matches-damage`
19. The page is built from the shared components, with no raw button, field or table of its own. `same-thing-same-way.shared-components-only`
20. The page sits in one of the shared layouts (the app frame with the list page's `IndexFrame`, a form, a detail or a settings page), and a new layout says why none fit. `same-thing-same-way.shared-layouts`
21. A new shared component or layout names the closest existing one and why it was not enough. `same-thing-same-way.new-says-why`
22. The same act has the same name on every page: "Delete" is not "Remove" on the next. `same-thing-same-way.same-name`
23. A page's own actions sit in the one place the project agreed: the page's action at the top right, the form's button at the foot of its card. `same-thing-same-way.same-place`
