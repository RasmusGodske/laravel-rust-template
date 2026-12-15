---
description: An authenticator app (time-based codes, RFC 6238) as a factor: setting it up with a secret the person adds to their app, and checking the six digits it shows.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor.
  - module: identity/user
    reason: The account name in the app is the person's email.
  - module: identity/authentication
    reason: Setting up asks for a recent verification, and the handlers read the current session.
  - module: identity/authentication/factor
    reason: A confirmed set-up makes a factor; every check writes a use and honours the lock-out.
  - crate: hmac
    reason: The code is an HMAC of the time step.
  - crate: sha1
    reason: The standard's codes are HMAC-SHA1, which is what authenticator apps compute.
  - crate: qrcode
    reason: The set-up shows the secret as a QR code, drawn on the server so the secret never goes to a third party.
  - crate: inventory
    reason: The module registers the hook that blanks the secret when its factor is retired.
---

# Authenticator code

- **Secret.** Set-up makes a random secret and shows it once, as a QR code (an `otpauth://` address), and as text to type in. It is stored **encrypted** (`authenticator_secrets`): it must be read back to check a code, so a hash would not do. It is never logged and never sent again. The row stays unconfirmed until the person types a valid code; only then is there a factor.
- **Check.** SHA-1, six digits, thirty seconds, one step of drift either way. The last step accepted is remembered, so a code (or an older one) cannot be used twice. Five failures in ten minutes lock the person out for a while (`FactorUseQueryService::locked`).
- **Retiring.** When the factor is retired its secret is blanked.
- **Used by.** The second-factor step (`AuthenticatorCodeVerifyQueryOnBehalfService::verify`) and step-up; setting up is `AuthenticatorCodeSetupCreationOnBehalfService`.
