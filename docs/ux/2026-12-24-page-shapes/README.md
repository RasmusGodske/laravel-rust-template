---
description: The UX pass that put the form, detail and guest pages of the template on shared frames, with the pictures after it (desktop and phone).
---

# Page shapes, 24 Dec 2026

Held against: the UX principles of design-principles 7.17 (page purpose, group by meaning, every state is designed, same thing same way).

- **A form page is `IndexFrame` + `FormPanel`:** the card of the fields, a hint under each free-text field that says what a valid value looks like, one primary button at the foot, no Cancel (the trail above is the way out). The car form, the invitation of a user and making a service account are built so.
- **A detail page is `IndexFrame` + `DetailPanel`:** the facts of one thing as label and value, the page's action at the top right (the car page).
- **The guest pages (sign in, sign up, second factor, consent) are on `GuestFrame`.**
- Pictures: `after-<page>-<desktop|mobile>.png`, from `npm run screenshots` on the branch. The pages before this change are the ones of version 0.19 (a form of fields with a Save and a Cancel side by side; a bare definition list).
- Pictures also of the magic-link and reset-password pages (with links the local inbox really holds), the phone's sign-in and the second-factor step (with `AUTH_SECOND_FACTOR=admins`); sign-up is taken with sign-up switched on. They were redone on 25 Dec: the first ones showed a 404, the sign-in page and a dead link.
- **Not held yet, said so:** the empty, failed and crowded states of each page: the pass held the pages' shape, not their states; the states are listed here for the pass that designs them: the car form with an error on the model year, the car page of a car that may not be changed (a written reason), a security page with no connected apps or tokens, a sign-up with an error.
