---
description: Proving who someone is and starting a session. Builds the Actor for every request, keeps sessions and revokes them in one place; the sign-in methods (password, magic link, OIDC) are built on top of it and all end at its one door.
level: platform
depends_on:
  - module: identity/actor
    reason: It builds the Actor every other module receives.
  - module: identity/user
    reason: Sessions point at a user, and a disabled user's sessions stop with them; the user holds no secret.
  - module: identity/api_token
    reason: A bearer token authenticates a request, and revoking everything a user has revokes their tokens too.
  - module: mcp/app
    reason: A bearer token of a connected MCP app authenticates a request, and revoking everything a user has revokes their apps.
  - module: activity
    reason: The retention job writes an entry, as the system.
  - module: support/runtime/jobs
    reason: The retention job carries a job context.
  - module: web_shell/breadcrumb
    reason: Its pages carry the breadcrumb trail type.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - crate: sha2
    reason: Link tokens are stored only as a hash.
  - crate: hex
    reason: The hash is stored as text.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/job_monitor
    reason: The retention job is watched, so it checks in with the monitor at the end of every run.
  - module: identity/authentication/factor
    reason: The Sign-in and security page lists a person's factors and their recent activity, and a finished sign-in attaches its uses to the session.
  - module: support/runtime/web_areas
    reason: Where a finished sign-in goes next is an area's front door, found without writing a path out.
  - module: identity/authentication/sign_in_method
    reason: The sign-in page a person is sent to when they are not signed in belongs to the sign-in methods.
  - module: support/runtime/translation
    reason: The sign-in and security page's texts are translated.
  - module: identity/authentication/sign_in_registry
    reason: "A session records its method by the key a registered method has, and the Security page lists the ways to sign in as each says of itself."
  - module: identity/authentication/sign_in_setting
    reason: "The security page lists the sign-in methods that are switched on, as the settings say now."
---

# Authentication

Everything below a handler receives an `Actor`; this module is the one place that builds it for a
request (`middleware/actor_extractor.rs`): a bearer token from the `Authorization` header, or the signed-in
session. Nothing else reads who is signed in.

- **One door, then steps.** Every method proves who someone is (and says how many factors it proved: one, or two for a
  passkey checked by face or fingerprint), then calls `SignInDoorService`. That starts a **sign-in attempt** (`sign_in_attempts`: who,
  method, what was proven, expires in 15 minutes), which grants no access. The registered **steps** run in order; each answers
  "does this person need me?" and says when it is done (`SignInStepCompletionService`). Only when every step that applies is
  done does the attempt become a session (a new session id, one `user_sessions` row with the method and how many factors were
  proven) and the sign-in log is written. Sessions are rows: the cookie's session holds the row's id and **every request checks
  the row is live**. See [sign-in steps](modules/sign_in_step/README.md); any module adds a step with
  `SignInStepRegistration`, nothing here changes.
- **Where the person was going.** A signed-out visitor who asks for a page inside `/app` with a link (the consent page an app opens, a bookmark) is sent to sign in and the address is kept in the session (`SignInIntendedService`, written by `require_signed_in`); when the last step is done, signing in goes on to it, once. Only an address inside `/app` is kept or used, so a sign-in never sends a person to another site.
- **Project rules in one place.** `config/sign_in_rules.rs` (`SignInRules`, settings `AUTH_SECOND_FACTOR` = `off`, `admins` or
  `everyone`, `AUTH_SESSION_DAYS`, `AUTH_STEP_UP_MINUTES`) holds who must use a second factor, how long a session lasts and
  how fresh a verification must be for which action. The template reads it at two points: the second-factor step and the
  step-up check. There is no "remember this device": a session records the factors proven and lasts as long as the project sets.
- **Factors.** The ways a person proves it is them now (passkey, authenticator code, email code, email link) live in
  [factor](modules/factor/README.md), with every use and failed attempt and the step-up check a sensitive action asks.
  The "Sign-in and security" page (`/app/settings/security`) composes them with sessions, tokens and connected apps.
- **Methods** are a family under `modules/sign_in_method/`: `password`, `oidc`, `magic_link` and `passkey`,
  each with its own table pointing at the user (the magic link and the passkey are factors too, and live once under `factor`). A project switches them on in config
  (`AUTH_METHODS`). How users come to exist is config too (`AUTH_SIGN_UP`): `invite_only` (the
  default), `open` or `both`.
- **Revoking in one place.** `UserSessionUpdateOnBehalfService` revokes one session, one token, or everything a user has;
  a disabled user's sessions and tokens stop with them.
- **Retention.** IP addresses and browser info in sessions and the sign-in log are blanked after
  `AUTH_RETENTION_DAYS` (90 by default) by a scheduled job; so are those of sign-in attempts and factor uses.
- **No enumeration.** Sign-in errors never reveal whether an email exists. Magic and reset links are
  single-use and expire within minutes. OIDC links an account by the provider's user id, never by email.

- **The way back in.** There are no recovery codes. A person who lost their factors gets a new email link (if the project allows it) or an admin
  resets them from the person's page (after verifying; the person is emailed). The last admin uses the server command
  `factors:reset <email>`.

See [sign-in methods](modules/sign_in_method/README.md), [sign-in steps](modules/sign_in_step/README.md) and [factors](modules/factor/README.md).
