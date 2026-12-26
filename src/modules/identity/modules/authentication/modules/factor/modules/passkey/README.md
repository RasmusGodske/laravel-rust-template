---
description: Passkeys as a factor - a key pair whose private half stays in the person's device and whose public half the server keeps. Registering one, proving one as a second factor or step-up, and finding who someone is from their passkey for a sign-in with no email.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor.
  - module: identity/authentication/sign_in_setting
    reason: Whether passkeys are a way to sign in decides whether a new passkey must be one the device can find without an address (`residentKey`).
  - module: identity/user
    reason: A passkey points at a user; the browser is told the person's email as the account name.
  - module: support/runtime/action_check
    reason: Its authorization answers are action checks.
  - crate: p256
    reason: Checks the ES256 signature of a passkey.
  - crate: ciborium
    reason: The attestation and the public key are CBOR.
  - crate: sha2
    reason: The site hash and the client data hash are SHA-256.
  - crate: base64
    reason: Everything binary crosses to the browser as base64url.
  - module: support/runtime/translation
    reason: The refusal reason for passkeys is translated.
---

# Passkey

A passkey replaces a password with a key pair. The private key stays in the device's secure storage and is unlocked by a face, a finger or the device code; the server keeps the public key (`passkey_credentials`: credential id, public key, counter, pointing at the shared `factors` row). Nothing to steal from the server, nothing to phish.

- **ES256 only, attestation `none`, user verification required.** A response without the user-present and user-verified flags is refused. A passkey is made as a discoverable credential (`residentKey: required`) while passkeys are a way to sign in, so a sign-in needs no email; where they are only a second step it stays `preferred`.
- **Passkeys made before this are unknown.** Until this version a passkey was made with `residentKey: preferred`: most devices (phones, platform keychains) then kept it discoverable, but a hardware security key may not have, and nothing was recorded. Such a passkey may not be found without an email typed (the sign-in sends no `allowCredentials`); it still works as a second step. To be sure, make a new one: it is `required`. An older hardware key that cannot store a discoverable credential cannot make one at all, and a person with only such a key signs in another way.
- **One-time challenges** (`passkey_challenges`), random, valid five minutes, used once. Origin and relying party id come from `APP_URL`.
- **A counter that does not move forward** (when either side is not zero) says the passkey was copied: refused and written down as a failure.
- **Locked out** after too many failures (`FactorUseQueryService::locked`).
- Every proof is a row in `factor_uses`; a passkey proves two factors at once, so the sign-in method passes `complete_with_two_factors`.

## What the page sends and gets (all binary values base64url, no padding)

Set up (signed in, `/app/settings/security/factors/passkey`):

1. `POST .../options` → `{ "publicKey": { challenge, rp, user, pubKeyCredParams, timeout, attestation: "none", excludeCredentials, authenticatorSelection } }`. Decode `challenge`, `user.id` and each `excludeCredentials[].id` to bytes, call `navigator.credentials.create`.
2. `POST ...` with `PasskeySetupInput`: `{ "name": "Martin's iPhone", "credential": { "id": cred.id, "response": { "clientDataJSON": b64(clientDataJSON), "attestationObject": b64(attestationObject) } } }` → `{ "id": "<factor id>" }`. A step-up is needed: a refusal is `403` with "Verify it's you first."

Prove (signed in, step-up): `POST .../verify/options` → `{ "publicKey": { challenge, rpId, timeout, userVerification, allowCredentials } }`; `POST .../verify` with `PasskeyAssertionResponse`: `{ "id": cred.id, "response": { "clientDataJSON", "authenticatorData", "signature", "userHandle" (or null) } }` → `{ "verified": true|false }`.

Sign in with no email: the passkey sign-in method (`sign_in_method/passkey`), where it is present, uses this factor.

## Personal data

| What | Where | Kept | Gone when |
| --- | --- | --- | --- |
| The credential id and the public key | `passkey_credentials`, pointing at the factor | while the factor exists, retired too (so history stays) | the user is erased: `PasskeyDeletionService::forget_user` |
| The open challenge | `passkey_challenges` (random, no name) | five minutes of use, then unused rows remain until the user is erased | the user is erased |

No private key, name or email is stored: the email is only read to tell the browser the account name, and never logged. The device name the person gives is the factor's `name`.
