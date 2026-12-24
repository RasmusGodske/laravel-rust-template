---
description: The ways a person proves it is really them, now - a passkey, an authenticator code, an email code, an email link - as the person set them up, every use of one and every failed attempt, and the step-up check a sensitive action asks.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor.
  - module: identity/user
    reason: Factors point at a user; an admin is whoever may manage actors.
  - module: support/runtime/action_check
    reason: Its authorization answers and the step-up check are action checks.
  - module: web_shell/breadcrumb
    reason: The admin page carries the breadcrumb trail type.
  - module: activity
    reason: A reset writes an entry, and entries about factors are visible to whoever may manage actors.
  - module: settings
    reason: The page of a person's factors hangs under Settings, so its trail starts with the settings module's step.
  - module: support/runtime/web_areas
    reason: The link a verification mails is the path of a route found from its handler.
  - module: support/runtime/outbound_mail
    reason: The person is told by email when their factors were reset.
  - module: identity/authentication/factor/authenticator_code
    reason: Verifying and setting up an authenticator app are done by its kind.
  - module: identity/authentication/factor/email_code
    reason: Verifying and setting up email codes are done by its kind.
  - module: identity/authentication/factor/email_link
    reason: Verifying and setting up email links are done by its kind.
  - module: identity/authentication/factor/passkey
    reason: Verifying passkeys is done by its kind.
  - module: support/runtime/translation
    reason: The page that lists a person's factors and the retire action are translated.
---

# Factor

A factor is one piece of evidence: something you know, have or are. One shared row in `factors` per factor a person set up (user, kind, name like "Martin's iPhone", added, last used, retired); each kind keeps its own details in its own table pointing at that row. Users only: a service account never has a factor.

- **Uses.** `factor_uses` has every use and every failed attempt, whatever the kind and whichever way it was proven (at sign-in or as a step-up). "Verified in the last N minutes?" and "too many failures?" are one query each and never ask a kind. The activity log only gets a copy to show; code never checks it.
- **Step-up.** A sensitive action asks `FactorStepUpQueryOnBehalfService::check(session, action)`. The answer is an action check: allowed, or refused with "Verify it's you first." A verification counts for the minutes the project sets for that action ([sign-in rules](../../README.md)).
- **Retired, not deleted.** Removing or resetting a factor sets `retired_at`; the history stays.
- **The way back.** An admin resets one, some or all of a person's factors (`FactorResetUpdateOnBehalfService`, after verifying): they are retired, the person's sessions end and they get an email naming who did it; the next sign-in sets up a new one when the project's rule needs it. `factors:reset <email>` does the same from the server, for the last admin.
- **Same kind is not a second factor.** A second factor must be a different kind than the sign-in method (`FactorKind::as_sign_in_method`).
