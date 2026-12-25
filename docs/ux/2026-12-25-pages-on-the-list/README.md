---
description: The UX pass that put the pages of the sign-in settings branch on the list of UX decisions, with before and after pictures (desktop and phone).
---

# Pages on the list of UX decisions, 25 Dec 2026

Held against: the [list of UX decisions](../../ux-decisions.md) as it stands (a starting list), and the UX principles of design-principles 7.17.

- **A row with several actions says "Actions".** `ActionMenu` is an outlined button with the word and a chevron, not three dots (`row-actions-display.several`). Users and Service accounts.
- **Making something with up to three fields is a dialog over the list, with a Cancel** (`form-placement.small`): "Create service account" and "Invite a user" (the word is the invitation that goes out). The pages that did it before stay reachable by their address and are on the old-files list. A form with more fields stays a page: adding a provider.
- **A row that can only be opened has one button, "Open"** (`row-actions-display.one`): the OpenID Connect providers, on a phone too. An empty list of providers leads to adding one (`empty-display.made-elsewhere`: a provider is added on a page of its own).
- **On a phone a list is rows, not a table that is cut off** (`collection-display.can-grow`): Users, Service accounts and the providers.
- **Removing a provider is in the page's Actions menu** (`page-actions-placement.rest`: everything that destroys), and asks in a dialog that names what stops working (`action-confirmation.reaches-further`), in place of a red button and a notice that opened inside the page. `after-oidc-show-actions-*` shows the menu open.
- **Erasing a person asks first** (`action-confirmation.reaches-further`): the dialog names what goes with it (`after-users-erase-*`); before, one menu choice erased for good.
- Every page of the branch names its decisions in a `UX decisions:` line; Users and Service accounts left the old-files list.
- Pictures: `before-<page>-<desktop|mobile>.png` is the branch as it was before this pass (main taken in, 0.19), `after-<page>-<desktop|mobile>.png` as it is now. Sign-in settings and the provider form had no change of shape (they have only an after picture, the first they have in the repository).
- The pictures of sign-up, second factor, magic link and reset password in `../2026-12-24-page-shapes/` are redone: they showed a 404, the sign-in page and a dead link. They are now taken with sign-up switched on, with `AUTH_SECOND_FACTOR=admins` while signing in as the dev admin, and with links the local inbox really holds.
- **Not held yet, said so:** the Security page (rebuilt in a later pass), the empty, failed and crowded states of each page, and the person's own two-factor page. The old pages for making one thing (`/app/settings/service-accounts/create`, `/app/settings/users/create`) are still reachable.
