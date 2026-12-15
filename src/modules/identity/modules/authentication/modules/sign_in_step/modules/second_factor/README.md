---
description: The sign-in step that asks for a second factor - when the project's rule says this person needs one and the method did not already bring two - and, when they have none they can use, sets one up before they get in.
level: platform
depends_on:
  - module: identity/authentication/factor
    reason: The person proves one of the factors they set up, or sets one up.
  - module: identity/actor
    reason: The person in the middle of a sign-in acts as themselves, for factor services only.
  - module: web_shell/breadcrumb
    reason: Its page carries the breadcrumb trail type.
  - module: support/runtime/web_areas
    reason: The step's page is found from its handler, so no path is written out.
  - module: identity/authentication/factor/passkey
    reason: A passkey is proven, or made, here.
  - module: identity/authentication/factor/email_code
    reason: Email codes are proven, or set up, here.
  - module: identity/authentication/factor/authenticator_code
    reason: An authenticator app is proven, or set up, here.
  - module: identity/authentication/sign_in_method
    reason: A person with no sign-in in the middle is sent back to the sign-in page.
  - module: identity/user
    reason: Whoever may manage actors is an administrator for the project rule.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# Second factor

The step is `second_factor`, order 10. **Does this person need me?** Yes when the project's rule requires a second factor for them
(`AUTH_SECOND_FACTOR`: `off`, `admins`, `everyone`) and the sign-in method has not already proven two: a passkey with its
face or fingerprint check counts as two, and so does a provider that brings its own two-factor (OIDC).

- **A different kind than the method.** A second email link after a magic-link sign-in adds nothing, so the page offers only factors
  of another kind than the method used.
- **None to use.** A person with no factor they can use sets one up here before they get in. This is also how an admin reset
  ends: their factors were retired, so the next sign-in sets up a new one. Setting up here is allowed only then; a person who
  has a usable factor sets up more only from "Sign-in and security", after verifying.
- **Failures** are counted across every kind (`factor_uses`); too many lock the person out for a few minutes.
- The attempt lives 15 minutes; nothing here grants access until the last step is done.
