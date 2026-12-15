---
description: Signing in on a phone with a key the phone keeps behind Face ID or a fingerprint, a faster way back in when the session has run out. A key belongs to one phone, is rotated on every use, and can be revoked; the same record holds the phone's push token.
level: platform
depends_on:
  - module: identity/actor
    reason: Every action receives an Actor; a key is issued to a signed-in user.
  - module: identity/user
    reason: Admins may see entries about phones, through the user module's authorization service.
  - module: activity
    reason: Issuing and revoking a key write an entry in the same transaction.
  - module: web_shell/breadcrumb
    reason: The page that lists a person's phones carries the breadcrumb trail type.
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - crate: sha2
    reason: Only the hash of a key is stored.
  - crate: hex
    reason: The hash is stored as text.
---

# Device key

A faster way in, **not an extra lock**: the person signs in the normal way once, the phone asks for a key, and keeps it in its secure
storage (Keychain, Keystore) behind Face ID or a fingerprint. When the session has run out, a glance reads the key and posts it; the
server starts a normal session. Without biometrics the person signs in again the normal way.

- A key is shown **once** (when issued, and again each time it is rotated). The database holds only its SHA-256 hash.
- **Rotated on every use.** The answer to a sign-in carries the new key, which the phone stores. The hash of the key just replaced is
  kept until the next use. If a replaced key is ever used again, someone copied it: the phone is **revoked for good** and the use is
  refused.
- A key expires after a year of not being used (the lifetime restarts at every use), and is refused when revoked, expired, or when its
  user is disabled or erased (the door refuses a disabled user; erasing a user deletes their phones).
- A phone is one row in `device_key_sign_ins`: label, platform, the key's hash, the previous key's hash, the push token the push module
  sends to, and when it was last used. Rows are revoked, never deleted, except when a user is erased.
- Switched on with `AUTH_METHODS=...,device_key`. Everything about the shell (the bridge, secure storage) is the phone's; this module
  knows only a key as text.
- A person sees their phones, and revokes any, on `/app/settings/phones`.
