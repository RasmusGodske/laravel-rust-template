---
description: The family of ways to prove who you are - password, magic link and OIDC. Each keeps its own table pointing at the user, and every one ends at the authentication module's single door. It also owns the sign-in and sign-up pages and how users come to exist.
level: platform
depends_on:
  - crate: sha2
    reason: "An address is counted against its limit by a hash of it, so the cache holds no email."
  - crate: hex
    reason: "The hash is kept as text."
  - module: identity/authentication/sign_in_registry
    reason: "Every method registers there once: the page asks for their part of the page, a new account asks what each gives it, erasing a user asks each to forget, and none is named here."
  - module: identity/authentication/factor
    reason: Erasing a user forgets their factors, the magic link and the passkey being factors that live there.
  - module: identity/actor
    reason: Creating a user is done for an Actor.
  - module: identity/user
    reason: Methods point at a user and look users up by email or id through the user module's identity service.
  - module: web_shell/breadcrumb
    reason: Its pages carry the breadcrumb trail type.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
  - module: support/runtime/translation
    reason: The sign-in form's labels and its switched-off message are translated.
  - module: identity/authentication/sign_in_setting
    reason: "Which methods are on and how people get an account are the sign-in settings, read through it."
---

# Sign-in methods

A user knows nothing of how they sign in. Each method is a module of its own under `modules/`, built on top of the user, with its own README, its
own table (a migration of its own) and its own route file. Creating a user, erasing one and the settings overview name no method (the sign-in, sign-up and phone pages still do: the next change takes them in): a method is added or deleted by its folder, its route file, its
line in `modules/mod.rs` and its row here (the docs check wants every README linked from a doc).

| Method | Table | Proves who someone is by |
| --- | --- | --- |
| [password](modules/password/README.md) | `password_sign_ins` | a password, stored as a hash |
| [magic link](modules/magic_link/README.md) | `magic_link_sign_ins` | a single-use link sent to their email |
| [passkey](modules/passkey/README.md) | none (the passkey is a factor) | a passkey checked by face, finger or device code |
| [OIDC](modules/oidc/README.md) | `oidc_sign_ins` | the provider's user id, never the email alone |

A user can have several. Which methods are on is the sign-in settings (the `AUTH_METHODS` setting of the deployment, or what an admin saved); a method that is
on by a rule of its own (OpenID Connect: a provider is active) says so itself. Erasing a user has every registered method forget its rows
(`SignInMethodDeletionService::forget_user`).

The family also owns the guest pages (sign in, sign up) and how users come to exist: `RegistrationCreationService` (the first
admin) and `RegistrationCreationOnBehalfService` (sign-up and invitation, each only where `AUTH_SIGN_UP` allows).

**Every method registers once** (`SignInMethodRegistration`, see [sign-in registry](../sign_in_registry/README.md)), from its own module, and this module asks the
registrations and names none: the sign-in page asks for the part of the page a method adds (OpenID Connect: its provider buttons) and where to send the person straight away,
creating a user (`RegistrationCreationService`) tells each what a new account gets (a link to use, a password), `SignInMethodQueryService` asks whether the account
has a credential of its own, and `SignInMethodDeletionService::forget_user` has each forget its rows. Deleting a method's module removes it from all of these.

## The sign-in page

The page's data is a list of the ways that are on **and work now**, each `{ key, group, order, data }` (`SignInRegistryWay`); a way with nothing to show is not in it. The
page places them by group (`one_press`: a provider, a passkey; `email`: the ways that take an address) and names no method; each method's part of the page lives in
the method's own folder, in the frontend as well (`modules/<method>/signInPart.ts`, found by its key). The email group owns the address field: no way owns it, and none
knows another. With no way that works the page says so plainly (and the log names `AUTH_METHODS`) instead of being empty.

**Email first, only where it decides something.** When some way that is on answers by address (`next_step`: a provider that owns the address's email domain), the page
asks the address first (`POST /auth/sign-in/next`) and either sends it to the provider or shows the ways on a second step, the address kept in the session ("Use another
email" clears it; `/auth/sign-in?email=` with an address starts step one with it filled in). Otherwise email and the ways stand on one page. The answer depends on the
address's domain and the configuration only, never on whether an account exists, and the step is limited per address (hashed in the cache) and per client. **A project that
adds a rule of its own to `next_step`** (this address has an account, so send it to that provider) tells anybody who types an address whether it has one: do not.
