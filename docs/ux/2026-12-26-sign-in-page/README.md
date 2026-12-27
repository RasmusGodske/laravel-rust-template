---
description: "The pictures of the sign-in page made of the sign-in methods themselves, 26 Dec 2026: every case at 1280 and 390, and the settings page that says why a way is not shown."
---

# The sign-in page, 26 Dec 2026

Held against the brief (grouping, only what works), the UX decisions it names (`unavailable-display.never-allowed`, `empty-display.nothing-to-make`, `action-feedback.failed`) and the stock components. Taken with `node pics.mjs` (one server per case, its own environment) at 1280 and 390, whole page.

- `before-sign-in-*`: the page on main: loose text on white, three fixed forms.
- `everything-on-*`: providers, the passkey, "or with your email", email, password with "Forgot password?", Sign in, the email link below as "instead" (the development provider "dev" shows outside production).
- `password-and-passkey-*`, `password-only-*`, `passkey-only-*`, `one-provider-only-*` (taken as in production: no development provider), `email-link-only-*` (the field and one button).
- `mail-goes-nowhere-*`: mail is only written to a log: no email link and no "Forgot password?".
- `nothing-works-*`: a guest reads no variable name; the log and Settings name them.
- `settings-on-not-shown-*` and `settings-refused-*`: the reason stands directly under the email link's own line; a save that leaves no way that works is refused with the reasons.

Not here: the two steps of the email-first page (they need a provider that owns an email domain, in the next pull request).
