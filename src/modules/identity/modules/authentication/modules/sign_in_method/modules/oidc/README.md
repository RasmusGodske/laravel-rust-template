---
description: Signing in with an OpenID Connect provider (Google, Authentik or any other OAuth server set in config). An account is linked by the provider's user id, never by email alone.
level: platform
depends_on:
  - module: identity/actor
    reason: A person who signs up with a provider is registered as an anonymous actor.
  - module: identity/user
    reason: The method points at a user and may register one when sign-up is open.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
---

# OIDC

- Providers are set in config (`OIDC_PROVIDERS`, with their client id and secret in the environment).
  The framework's social login does the redirect, state check and profile lookup.
- A link is `(provider, subject)` in `oidc_sign_ins`. **An email is never enough** to link or sign in:
  a person links a provider while signed in (from their settings), or creates an account with it when
  sign-up is open.
- In development and tests the framework's fake provider stands in, signing in as a chosen user.
