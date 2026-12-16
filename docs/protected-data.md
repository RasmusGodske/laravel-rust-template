---
description: How stored secrets are protected - hash what is only compared, encrypt what must be read back, rotate the key with previous keys, keep the key apart from the data, and what still needs a person.
---

# Protected data

## The litmus test, asked when a column is added

1. Would it hurt someone if it leaked in a database dump? (Health details, notes about a person, private messages: yes. A car's make: no.)
2. Do we search, sort, filter or check uniqueness on it in the database? Then it cannot be encrypted: say so, with that reason.
3. Is it a secret? Only compared (our own tokens and codes): **hash**. Must be used again: **encrypt**.

The answer goes in [the register](personal-data.md), in the same pass as the personal-data sorting: each column says `sensitive`, and `hashed`, `encrypted` or why neither.

## What the template does

| Stored | How | Where |
| --- | --- | --- |
| Passwords | a slow password hash | `password_sign_ins.password_hash` |
| API tokens, MCP tokens and codes, sign-in and reset links, email codes, passkey challenges | a hash; a token is shown once, when it is made | `*_hash`, `passkey_challenges.challenge` |
| The authenticator secret | encrypted with `APP_KEY` (`Encrypted<String>`), read back to check a code | `authenticator_secrets.secret_encrypted` |

Every read and write of an encrypted column goes through the framework's `Encrypted` type, which redacts its `Debug` output and cannot be serialised by accident.
A decrypted value is never cached or logged; a project that stores more reads it only where it uses it.

## The key

`APP_KEY` is read at start, and **the app refuses to boot without a usable one** (`ProtectedKeyProviderService`, tested). It is never in the image (the
`protected-data` check: no `APP_KEY` in the Dockerfile, `.env` in `.dockerignore`, an empty `APP_KEY=` in `.env.example`) and never in the database.

### Rotating it, with the app running

1. Copy the current `APP_KEY` into `APP_PREVIOUS_KEYS`, then generate a new `APP_KEY` (`laravel key:generate --force`). New writes use the new key; reads accept both.
2. Re-encrypt in the background: `protected-data:reencrypt <administrator email>` (and a daily scheduled job that does the same with no person behind it) walks every registered column and records its position, so it can be stopped and resumed.
3. Check nothing uses the old key: `protected-data:status <administrator email>` lists, for each encrypted column, how many values are still on a previous key and **fails while any is**. The check, not a date, ends the rotation.
4. Retire the old key: remove it from `APP_PREVIOUS_KEYS`.
5. Keep it, out of use, until the last backup made with it has expired, then destroy it.

A new encrypted column registers itself with `inventory::submit! { ProtectedColumn { .. } }` (see the authenticator secret) so steps 2 and 3 include it.
Sessions are signed with the same key, so rotating it signs nobody out while the old key is in `APP_PREVIOUS_KEYS`.

### Where the key lives, and a second way in

The key lives in the deployment's secret store, listed on the project's list of secrets as the key that protects the authenticator secrets, with this page as its rotation steps.
**Not yet:** a second way in. Losing the key loses every authenticator secret (people set up a new factor; nothing else is lost), so the store should have a second owner, or
a sealed offline copy held by whoever owns the data. That needs a person and a real deployment.
