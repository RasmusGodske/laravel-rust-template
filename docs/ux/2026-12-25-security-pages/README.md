---
description: The UX pass that split the Security page into one page per job, with the pictures after it (desktop and phone), and the small corrections of the pages that came before.
---

# Security pages, 25 Dec 2026

Held against: the [list of UX decisions](../../ux-decisions.md) (a starting list) and the UX principles of design-principles 7.17.

- **Sign-in and security is a page of cards** (`after-security-*`), one card for each job; each job is a page of its own: where you are signed in (`after-security-sessions-*`), API tokens (`after-security-tokens-*`, and the dialog that makes one, `after-security-tokens-create-*`), connected apps (`after-security-apps-*`), how you sign in and two-step verification (`after-security-factors-*`). The page before this was one long page with a form open in it (`../2026-12-24-page-shapes/after-security-*`).
- A list that can grow is a table in pages on a wide screen and rows on a phone; a small list is rows in a card; every setup is a dialog that fills the screen on a phone, with a Cancel, and a failed answer is said in the dialog that asked.
- **A failed sign-in keeps the email** and empties only the password (`after-sign-in-failed-*`).
- **Small corrections** the coordinator asked for: a confirmation is titled with the thing (`after-users-erase-*`: "Erase Alma Larsen?"); the page description is under the title and the action at the full width on a phone (`after-users-*`, `after-service-accounts-*`, `after-oidc-providers-*`); the provider is made with "Create provider" (`after-oidc-new-*`, `after-oidc-providers-*`); Personal settings names itself once on a phone (`after-profile-*`); the magic-link pictures in `../2026-12-24-page-shapes/` now show the page of a link that works (they showed a dead one).
- **On a phone every list of this page is rows that say every fact** (`collection-display.can-grow@phone`): a session (device, signed in with, where from, last seen, Sign out), a token (created, last used, expires, Revoke) and a connected app (connected, last used, Disconnect). The first pictures showed a cut table. With data at both widths: `after-security-tokens-*` (two or more tokens), `after-security-tokens-secret-*` (the dialog that shows a new token's secret once, with Copy), `after-security-apps-*` (one app), `after-security-sessions-*`, and a wrong code said at its field in its dialog (`after-security-wrong-code-*`).
- **The cards of Security and Settings are a compact row on a phone** (icon, title, one line, count) so that more than one fits (`after-security-*`, `after-settings-*`).
- Pictures are taken on the dev instance with the dev admin; the sessions and apps pages show the dev data.
- **Not held yet, said so:** the empty and failed states of every page, the state of a person with several factors set up, and a page for one person with tabs (not in this version).
