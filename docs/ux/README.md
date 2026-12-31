---
description: "Where the pictures of a UX pass are kept and how to make them: before and after, desktop and phone, every state a change made or changed."
---

# UX passes

A pull request that adds or changes a page keeps its pictures here, in a folder named for the day and the change
(`docs/ux/2026-12-24-page-shapes/`): one picture before and one after of each page it changed, on a desktop and on a phone,
and one of each state it made or changed (empty, failed, crowded). A reader holds the changed page against the UX principles
on these pictures; a change to a page with none has not been looked at.

- `npm run screenshot -- /app/cars after-cars-desktop.png` and `... --phone` make one picture as the dev admin;
  `npm run screenshots` makes every page, on a desktop and on a phone, into `storage/screenshots/`.
- Take the before pictures on the branch point, before the change; name them `before-<page>-<desktop|mobile>.png` and
  `after-<page>-<desktop|mobile>.png`.
- A `README.md` in the folder says what the pass held the pages against, what changed and what was left.

## Passes

- [Page shapes, 24 Dec 2026](2026-12-24-page-shapes/README.md): forms, details and guest pages on shared frames.
- [Pages on the list of UX decisions, 25 Dec 2026](2026-12-25-pages-on-the-list/README.md): "Actions", dialogs for small forms, "Open", rows on a phone.
- [Security pages, 25 Dec 2026](2026-12-25-security-pages/README.md): one page per job, guest forms that keep what was typed, a confirmation titled with the thing.
- [The sign-in page, 26 Dec 2026](2026-12-26-sign-in-page/README.md): made of the sign-in methods themselves; every case at 1280 and 390.
- [Connecting a company login from Security, 31 Dec 2026](2026-12-31-connect-a-sign-in/README.md): a Connect beside each provider, a message when it cannot be reached or the person must verify first.
