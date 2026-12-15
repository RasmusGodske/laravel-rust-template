---
description: Keeping what the app stores encrypted rotatable - each encrypted column registers itself, a resumable re-encryption walks them to the current key, and a status says which values still use an old key before it is retired.
level: foundation
depends_on:
  - crate: inventory
    reason: Each encrypted column registers itself with `inventory::submit!`, so this module knows no domain.
---

# Protected data

The key is `APP_KEY`; the keys it replaced are in `APP_PREVIOUS_KEYS` (the framework tries the current key, then each previous one). Rotation is in
[protected data](../../../../../../../docs/protected-data.md): add the new key, re-encrypt in the background, check nothing uses the old key, retire it, keep it
until the last backup made with it has expired.

- A module that stores an **encrypted** column submits a `ProtectedColumn` (a name, how many values still use a previous key, and
  how to re-encrypt one batch after a position). Nothing else here knows what the column is.
- `protected-data:reencrypt` re-encrypts a batch of every column and records where it got to in `protected_data_rotations`, so it
  can be stopped and resumed. It is on the schedule (daily): with nothing on a previous key it does nothing.
- `protected-data:status` prints how many values of each column use a previous key and **fails while any does**: that is the check that
  ends a rotation, not a date.
- A value is never decrypted into a log: nothing here prints one.
