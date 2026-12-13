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
  - module: identity/authentication/sign_in_method
    reason: The sign-in page a person is sent to when they are not signed in belongs to the sign-in methods.
---

# Authentication

Everything below a handler receives an `Actor`; this module is the one place that builds it for a
request (`middleware/actor_extractor.rs`): a bearer token from the `Authorization` header, or the signed-in
session. Nothing else reads who is signed in.

- **One door.** Every method proves who someone is, then calls `SignInDoorService`, which starts the
  session (a new session id, one `user_sessions` row with the method used) and writes the
  sign-in log. Sessions are rows: the cookie's session holds the row's id and **every request checks
  the row is live**.
- **Methods** are a family under `modules/sign_in_method/`: `password`, `oidc` and `magic_link`,
  each with its own table pointing at the user. A project switches them on in config
  (`AUTH_METHODS`). How users come to exist is config too (`AUTH_SIGN_UP`): `invite_only` (the
  default), `open` or `both`.
- **Revoking in one place.** `UserSessionUpdateOnBehalfService` revokes one session, one token, or everything a user has;
  a disabled user's sessions and tokens stop with them.
- **Retention.** IP addresses and browser info in sessions and the sign-in log are blanked after
  `AUTH_RETENTION_DAYS` (90 by default) by a scheduled job.
- **No enumeration.** Sign-in errors never reveal whether an email exists. Magic and reset links are
  single-use and expire within minutes. OIDC links an account by the provider's user id, never by email.

See [sign-in methods](modules/sign_in_method/README.md).
