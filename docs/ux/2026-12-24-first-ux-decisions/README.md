---
description: "The pass that held the cars pages and personal settings to the first UX decisions: what changed, what was left, and the pictures before and after (desktop and phone)."
---

# The first UX decisions, 24 Dec 2026

Held against: the list of UX decisions ([docs/ux-decisions.md](../../ux-decisions.md)).

| Page | Keys it names | Before | After |
|---|---|---|---|
| Cars (`/app/cars`; on a phone rows with the search above and a tap opens a car, not a table) | `collection-display.can-grow`, `row-actions-display.one`, `empty-display.made-elsewhere`, `empty-display.nothing-matches`, `page-actions-placement.main`, `new-thing-wording.made-now`, `column-sorting.*` | `before-cars-desktop.png`, `before-cars-mobile.png`, `before-cars-nothing-matches-*.png` ("New car") | `after-cars-*.png`, `after-cars-nothing-matches-*.png` ("Create car") |
| A car | `page-actions-placement.main`, `unavailable-display.blocked-now`, `record-sections-display.little-to-show` | `before-car-*.png` | `after-car-*.png` (the reason a car cannot be changed is a tooltip on a wide screen and written under the title on a phone) |
| Create car (the form) | `form-placement.small`, `new-thing-wording.made-now`, `action-feedback.failed` | `before-car-create-*.png` (a page of its own: "New car", "Save" and "Cancel") | `after-car-create-*.png` (a dialog over the list on a wide screen and filling the screen on a phone, with a Cancel and "Create car" as the finishing button; a refusal stays at the field with the dialog open) |
| Personal settings | `action-feedback.worked` | `before-profile-saved-*.png` (a banner across the page) | `after-profile-saved-*.png` (a toast fixed to the window's lower corner, clear of the Save button on both widths, closable, gone after a few seconds) |

- **Not held, said so:** the old form page of a car (`/app/cars/create`, `/app/cars/{id}/edit`) is still reachable by its address and is on `harness/ux-decisions/old-files.json` with the other pages that do not say their keys yet; nothing links to it any more, and it goes in a following change. The empty lists of the activity page, Settings and the phone's cars list fit none of the other empty situations (nothing can be made from there), so the list has one more, `empty-display.nothing-to-make` (answer: the reason, no button). A failed action is still shown in a banner on the sign-in pages: `action-feedback.failed` (a message at the field or button) is not built there yet.
