---
description: A single-use link sent to the person's email, as a factor and as the thing the magic-link sign-in method is built on. It lives once, here; the sign-in method only says who may use it.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor, and only a person has email links.
  - module: identity/user
    reason: The link is sent to the address the user module holds.
  - module: support/runtime/outbound_mail
    reason: The link is sent by email.
  - module: support/runtime/action_check
    reason: Its authorization answers are action checks.
  - module: support/runtime/translation
    reason: The email-link setup messages and the sign-in email's subject and intro are translated.
---

# Email link

- **Made and mailed here.** `EmailLinkRequestCreationOnBehalfService` makes a link (`LinkTokenCreationService`, stored only as a hash) and mails it; the page that confirms it is named by the caller (`path_of`), so the sign-in method and the factor each keep their own confirm page. Opening a link only shows a confirm page; using it happens on the button, so a mail scanner does not use it up.
- **As a sign-in method** ([magic link](../../../sign_in_method/modules/magic_link/README.md)): `send_sign_in_link` and `consume_sign_in_link`.
- **As a factor** (kind `email_link`): `EmailLinkSetupCreationOnBehalfService::confirm` is one click, step-up checked when signed in. Nothing is proven at set-up: every later use mails the link to the address on the account. `EmailLinkVerifyUpdateOnBehalfService::verify(ctx, secret)` uses the link only if it was made for this person, so a link opened in another browser, whose person is not the one holding the sign-in, is left alone. A second factor must be a different kind than the sign-in method, so after a magic-link sign-in this kind is not offered.
