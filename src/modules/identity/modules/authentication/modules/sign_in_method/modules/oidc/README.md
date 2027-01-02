---
description: "Signing in with OpenID Connect providers, those the deployment sets (from its environment, never in the database) and the ones an admin adds (rows, the secret encrypted), merged by key. It owns the providers, their pages, the flow, and the link between a person and a provider by key."
level: platform
depends_on:
  - module: identity/actor
    reason: The person who signs in is registered, and acts, as an anonymous actor until the account is found or made.
  - module: identity/user
    reason: The method points at a user, registers one at the first sign-in, and may make a user an admin by the provider's group.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/translation
    reason: The provider sign-in's refusals (account not linked, no such user) are translated.
  - module: identity/authentication/sign_in_registry
    reason: "Its one registration: the settings line, the buttons, going straight, and forgetting a user."
  - module: identity/authentication/sign_in_setting
    reason: "Whether OIDC is on is a sign-in setting; the pages' trails pass through the Sign-in page."
  - module: identity/authentication/factor
    reason: "Connecting a provider to an account asks the same recent proof as changing how one signs in (the step-up check)."
  - module: support/runtime/jobs
    reason: "The session check is a scheduled job, which carries a job context (no actor)."
  - module: support/runtime/web_areas
    reason: "The address the provider sends the visitor back to is found from the callback handler."
  - crate: inventory
    reason: "Its registration, its table columns and its visibility registrations are submitted at compile time."
  - crate: base64
    reason: "The ID token's claims and the PKCE challenge are base64url."
  - crate: sha2
    reason: "The PKCE challenge is the SHA-256 of the verifier."
  - module: app_setting
    reason: "The go-straight setting is declared there and read and saved through it; a setting's source (the deployment or saved) is its answer."
  - module: settings
    reason: "The pages' trails start with the settings module's step."
  - module: web_shell/breadcrumb
    reason: "Its pages carry the breadcrumb trail type."
  - module: activity
    reason: "Adding, changing and removing a provider write an entry in the same transaction, with the key and never the secret; so does a person the provider no longer lets in, by the schedule, with the person's id; so does a sign-in refused because the provider did not vouch for the address (an entry about the provider, with no address)."
  - module: support/runtime/protected_data
    reason: "A saved client secret and a saved refresh token are protected columns: they move to a new key with the others."
---

# OIDC

The module owns everything about OpenID Connect and nothing else knows OpenID Connect: the Sign-in overview links to its page, and the sign-in page shows its
buttons, through its one registration (`SignInMethodRegistration`), so removing this module leaves them as they were.

## Providers

Each provider has a **key** (`staff`: short, lowercase, underscores), a button **label**, an **issuer**, a **client id**, a **client secret**, a **groups claim**
(default `groups`), an **admin group** (empty: this provider makes no one an admin) and an **Active** flag. Only an active provider has a button on the
sign-in page, and **OpenID Connect is on when at least one provider is active** (it is not a method to tick; the overview only says whether it is on). The last
provider that is the only way in (no method ticked, no other provider active) cannot be switched off or removed. They come from two places, merged by key:

- **The deployment's** live only in the environment and are never written to the database. `OIDC_PROVIDERS` is a comma list of keys the deployment chooses
  (`staff,partners`; the key is not the vendor's name: two Authentik applications are two keys). Each key has its own variables, with the key in capitals:

  | Variable | What |
  | --- | --- |
  | `OIDC_<KEY>_NAME` | the button's label (the key when empty) |
  | `OIDC_<KEY>_ISSUER` | the issuer's address |
  | `OIDC_<KEY>_CLIENT_ID` | the client id |
  | `OIDC_<KEY>_CLIENT_SECRET` | the client secret; or `OIDC_<KEY>_CLIENT_SECRET_FILE`, the path of a mounted file that holds it (Kubernetes) |
  | `OIDC_<KEY>_GROUPS_CLAIM` | the claim that holds groups (default `groups`) |
  | `OIDC_<KEY>_ADMIN_GROUP` | the group whose members are admins |
  | `OIDC_<KEY>_EMAIL_DOMAINS` | the email domains this provider owns, comma separated (`company.example, other.example`); an address on one is sent straight to it |
  | `OIDC_<KEY>_ACTIVE` | `false` (or `0`, `no`, `off`) switches the provider off; anything else, or nothing, leaves it on |
  | `OIDC_<KEY>_TRUST_EMAIL` | `true` makes the provider the authority for its people's addresses: its word that an address is theirs is taken although its `email_verified` claim does not say so (off unless `true`; only for a provider the deployment sets, and for a sign-in the company runs) |

  There is no JSON variable. They show greyed on the page, "set by the deployment", and cannot be changed or removed there.
- **The added ones** are rows in `oidc_providers`, one each, the secret encrypted with the application's key (a protected column) and never shown back.
- **If the deployment and the database have the same key, the deployment wins**, and the row stays in the list marked "overridden" instead of being hidden. A
  page refuses to add a key the deployment sets.

**Never rename a key once people have signed in with it:** the link from a person to a provider (`oidc_sign_ins`: provider key, the provider's id for the
person) hangs on the key. Removing a provider leaves the links; adding a provider with that key again brings them back.

## Email domains

A provider may own **email domains** (a field on its page, `OIDC_<KEY>_EMAIL_DOMAINS` for the deployment's). An address typed on the sign-in page on one of them is sent straight to that
provider, before any password: the method answers the sign-in page's question "what next for this address?" (`next_step`), and because a way now answers by address the page asks the
address first. One domain belongs to at most one provider (a page refuses a second owner; for the deployment's providers the first in the list owns it). The answer depends on the
domain and the providers' settings only, never on whether the address has an account here: an address on an owned domain goes to the provider whether or not it is known, and
the provider then decides. **A project that sends an address to the provider only if an account exists tells anybody who types an address whether it has one: do not.** The column
`oidc_providers.email_domains` has a migration of its own, so deleting the method deletes it with the rest. **A provider that cannot be reached** (its configuration does not answer, or is not sound) never ends in a bare error page: the person goes back to the sign-in page, on the step they were on with the address kept, with "<provider> cannot be reached right now. Try again, or use another way." at the top, and a log line (`oidc.sign_in_not_started`).

On a machine, outside production, the development provider can be named and given domains (`OIDC_FAKE_NAME`, `OIDC_FAKE_EMAIL_DOMAINS`), so that the whole way through (an address on its domain goes to it, it signs in as a chosen user) can be tried with no outside provider.

## Pages (admins only, under Settings / Sign-in)

`/app/settings/sign-in/oidc`: the list of providers (deployment's greyed), "Add provider", and the one setting about OpenID Connect as a whole, whether the
sign-in page goes **straight to the provider** (declared here as `oidc.go_straight`, `OIDC_GO_STRAIGHT`, read and saved through `app_setting`).
`/create` adds one, `/{key}` opens one to change (its key never) or remove it. Changes are in the activity by key, never by secret.

## The flow

The authorization-code flow with PKCE, for the provider whose key is in the address (`/auth/sign-in/oidc/{key}`): the issuer's configuration is found at
`/.well-known/openid-configuration` (its endpoints must be the issuer's own origin, over https outside development, and redirects are not followed); state,
nonce and verifier are kept in the session and used once; the ID token (straight from the token endpoint over TLS, so its signature is not checked, as OpenID
Connect Core 3.1.3.7 allows) is checked for issuer, audience, expiry and nonce; the groups come from the groups claim of the ID token, or the user-info endpoint.

- **The account is made at the first sign-in** (a verified email, the name from the provider), whatever the sign-up setting says: the provider decides who comes
  in. If an account with that **verified email** exists already, the provider is linked to it instead, but only where that email is vouched for: a provider
  already vouched for it (the same person through another provider), or nobody got in with a credential of their own, a password (an account an admin invited).
  An account somebody signed up for with a password is not linked by an email alone: somebody could have signed up with a victim's email and kept the password. The way out is the person's own: **signed in, they connect the provider's account from Security** (the "Connect" beside Single sign-on). `POST /app/settings/security/oidc/{provider}/link` (a form with the page's token, so a link in a mail cannot start it) sends them to the provider with a flag in the pending login saying who started it; the way back, to the same callback, links the provider's id for the person to that user and starts no session. It is refused when the user in the session is not the one who started it, when they have not proved it is them recently (the step-up of changing how one signs in), and when that provider id is connected to another user (it is never moved). Nothing here matches an address.
  **An email is never enough without the provider's word that it is verified.** When the provider's `email_verified` is not true, no account is made or linked, and that is said: a warning in the log (`oidc.email_not_vouched`), an entry in the provider's activity for the administrator, and the sign-in page tells the person. Some providers' stock mapping always says `false`: either fix the mapping at the provider, or, for a sign-in the company runs, set `OIDC_<KEY>_TRUST_EMAIL=true` on that provider (the provider is then the authority for its people's addresses).
- **With an admin group set** on the provider, the person's admin flag follows the group at every sign-in (the last active admin keeps it). With none, admins
  are managed in the app.
- **Go straight**: with OpenID Connect the only method on, exactly one provider, and the setting on, the sign-in page sends the person there at once (not
  when they come back with a message to read, so a refusal does not loop).
- **A person the provider stops letting in loses their session here.** The sign-in asks for `offline_access`, and a provider that gives a refresh token has it kept (`oidc_refresh_tokens`, encrypted, one per person and provider). `OidcSessionCheckJob` (every ten minutes, no actor; `./server oidc:session-check` runs the same check by hand and says the counts) asks the provider with it for the people not asked for `OIDC_SESSION_CHECK_MINUTES` (30; 0 turns it off). A token the provider refuses (`invalid_grant`, `access_denied`) ends the sessions the person started through OpenID Connect (not those of a password), forgets the token and writes `oidc.session_ended` to the activity of the provider. A token is also dropped, without asking, when the person has no session through OpenID Connect left, when the person is forgotten, and when the provider is removed (nothing a provider gave is kept for another with the same key). A provider that cannot be reached, or fails on its own account (a client set up wrong), says nothing of the person: they stay, and it is asked again. A new token the provider gives replaces the old. A provider that gives no refresh token is not asked about: the sessions last their `AUTH_SESSION_DAYS`, and disabling the person in the app ends them at once. At the provider, allow the `offline_access` scope and refresh tokens for the client (in Authentik: add the `offline_access` scope mapping to the provider).
- In development and tests the fake provider (`/dev/oidc`) stands in beside the providers, signing in as a chosen user.
