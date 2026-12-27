---
description: Signing in with a passkey - a thin method over the passkey factor. The person needs no email and no password; one face, finger or device code counts as two factors.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf service acts for an Actor (a guest is the anonymous one).
  - module: identity/authentication/factor
    reason: The failure of a proof is written down by the factor.
  - module: identity/authentication/factor/passkey
    reason: The passkey factor proves who the person is; this method only uses it.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules are action checks.
  - module: support/runtime/translation
    reason: The refusal reason for signing in with a passkey is translated.
  - module: identity/authentication/sign_in_registry
    reason: "It registers once: the settings line."
  - module: identity/authentication/sign_in_setting
    reason: "Whether the passkey method is switched on is a sign-in setting."
---

# Passkey sign-in

A thin method: it knows nothing of keys or signatures. The [passkey factor](../../../factor/modules/passkey/README.md) finds the person from the passkey and proves it; this method calls the door with `complete_with_two_factors`, because a passkey that checked the person was there (face, finger, device code) is something they have and something they are or know. The second-factor step is then done.

Switched on with `AUTH_METHODS=passkey,...`; it is on from the start (the default of `AUTH_METHODS` has it), and works only on a secure address (https, or the machine's own): elsewhere it is on but not shown, and the settings say why. The sign-in page offers it as one press, and the browser also offers it inside the email field (`autocomplete="username webauthn"`, a conditional request that is dropped when the button is pressed or the form is sent).

- `POST /auth/sign-in/passkey/options` → the `publicKey` options with an empty `allowCredentials` (the device offers its own); 404 when off.
- `POST /auth/sign-in/passkey` with `PasskeyAssertionResponse` (see the factor's README) → `{ "to": "/app" }` or the path of the next step; `422` with "That passkey did not work." otherwise. Wrong tries are written down and the person is locked out after a few.
