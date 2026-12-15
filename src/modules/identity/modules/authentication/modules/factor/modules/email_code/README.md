---
description: Six-digit codes sent to the person's email as a factor. Set up by typing back the code that proves the inbox; used at sign-in or as a step-up by asking for a fresh code. Codes are stored only as a hash, work once, and expire within minutes.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor, and only a person has email codes.
  - module: identity/user
    reason: The code is sent to the address the user module holds.
  - module: support/runtime/outbound_mail
    reason: The code is sent by email.
  - module: support/runtime/action_check
    reason: Its authorization answers are action checks.
  - crate: sha2
    reason: Codes are stored only as a hash.
  - crate: hex
    reason: The hash is stored as text.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# Email code

A factor of kind `email_code`. Details live in `email_code_challenges` (user, purpose, code hash, wrong tries, expiry, used); the factor row itself is the shared one.

- **Set up.** `EmailCodeSetupCreationOnBehalfService::begin` mails a code; `confirm(session, ctx, code)` checks it and creates the factor ("Email codes"). Signed in, `confirm` first asks the step-up check; with no session it is the sign-in set-up path, and the caller has checked the person has no factor.
- **Use.** `EmailCodeVerifyUpdateOnBehalfService::challenge` mails a fresh code (only when the factor exists); `verify(ctx, code)` checks it. A code works once, for its purpose, within `AUTH_LINK_MINUTES`. Five wrong tries burn it, and `FactorUseQueryService::locked` stops a person with too many recent failures. Every try is written to `factor_uses`.
- **Nothing revealing.** `challenge` sends nothing and says nothing when there is no such factor; the code is never logged.
- Erasing a user calls `EmailCodeChallengeDeletionService::forget_user`.
