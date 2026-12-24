---
description: The UX pass that put the form, detail and guest pages of the template on shared frames, with the pictures after it (desktop and phone).
---

# Page shapes, 24 Dec 2026

Held against: the UX principles of design-principles 7.17 (page purpose, group by meaning, every state is designed, same thing same way).

- **A form page is `IndexFrame` + `FormPanel`:** the card of the fields, a hint under each free-text field that says what a valid value looks like, one primary button at the foot, no Cancel (the trail above is the way out). The car form, the invitation of a user and making a service account are built so.
- **A detail page is `IndexFrame` + `DetailPanel`:** the facts of one thing as label and value, the page's action at the top right (the car page).
- **The guest pages (sign in, sign up, two-factor, consent) are on `GuestFrame`.**
- Pictures: `after-<page>-<desktop|mobile>.png`, from `npm run screenshots` on the branch. The pages before this change are the ones of version 0.19 (a form of fields with a Save and a Cancel side by side; a bare definition list).
- Not held yet: the empty, failed and crowded states of each page (their pictures come with the pass that designs them), and the guest pages on a phone beyond the width of 390.
