---
description: What to do, place by place, to delete a person's data on request, in the order to do it.
---

# Deletion plan

Start with erasing the person in the app (Users, Erase): most steps below are done by it. Then the steps that need a person.

One step for each entry of the [register](personal-data.md); the `personal-data-register` check fails when an entry has no step or a step has no entry.

## `db.users`

Erase through the app (an administrator: Users, Erase). The name and email are replaced by a placeholder holding only the id, the person is disabled and everything they hold is revoked; it cannot be undone. The id goes on the erased-ids list (`ERASED_USER_IDS_FILE`).

## `db.service_accounts`

Nothing to do for a person: a service account holds no personal data. Delete the account when the machine is retired.

## `db.api_tokens`

Done by the erasure above: tokens of the person are revoked. Rows hold a hash and a label; the retention job deletes expired ones.

## `db.user_sessions`

Done by the erasure: every session is revoked. The retention job blanks the rest after `AUTH_RETENTION_DAYS`.

## `db.sessions`

Done by the erasure (the session is invalidated); rows expire with `SESSION_LIFETIME`.

## `db.sign_in_log`

Rows point at the person by id only. Erasure leaves the id, which resolves to "erased user"; IP address and browser info are blanked after `AUTH_RETENTION_DAYS` and the row is deleted after `AUTH_RECORD_DAYS` by `auth:retention`.

## `db.sign_in_attempts`

Expire in 15 minutes; the retention job blanks and deletes them. Nothing to do on request.

## `db.sign_in_methods`

Done by the erasure: `SignInMethodDeletionService::forget_user` deletes the password hash, the magic-link enrolment and the provider links.

## `db.link_tokens`

Done by the erasure (the person's links are deleted with their methods); the retention job deletes the used and expired.

## `db.factors`

Done by the erasure: `FactorDeletionService::forget_user` deletes every factor, retired ones too, with their uses and changes.

## `db.factor_uses`

Done by the erasure above; otherwise IP addresses are blanked after `AUTH_RETENTION_DAYS` and rows deleted after `AUTH_RECORD_DAYS`.

## `db.factor_changes`

Done by the erasure above; otherwise deleted after `AUTH_RECORD_DAYS`.

## `db.factor_secrets`

Done by the erasure: the authenticator secret, passkeys and pending codes of the person are deleted.

## `db.activity`

Nothing to remove: entries hold ids and event keys, never names. After erasure the id resolves to "erased user". If a project's event payload holds more, add its step here.

## `db.mcp`

Done by the erasure: the person's connected apps are revoked and their codes deleted.

## `db.dev_inbox`

Not in production. Clear it with `npm run dev:reset` or by the mail driver's clear.

## `db.cars`

No person in it. Nothing to do.

## `db.framework`

Cache entries expire; clear the cache and failed jobs (`failed_jobs`) if a person's data was in a payload; check queued jobs for the person's id.

## `db.protected_data_rotations`

Holds no personal data. Nothing to do.

## `files.none`

No file store. When a project adds uploads, add the step to delete a person's files here.

## `outside.mail`

Ask the mail provider to delete the messages and suppression entries for the address (their dashboard or API). In the fake driver `OutboundMailService::forget(address)` runs on erasure. Not automated for a real provider: a person does it.

## `outside.oidc_provider`

The provider keeps its own account; the app only forgets the link (done by the erasure). The person deletes their provider account with the provider.

## `outside.error_tracker`

Reports hold the actor id, never a name or email. If one was found to hold personal data, delete that issue in the tracker.

## `logs.application`

Lines hold request and actor ids only. Let them expire with the log store's retention; do not edit logs.

## `backups.database`

Never edit a backup. The deletion is complete when the last backup that held the person expires (see the register entry for the lifetime). After any restore run `users:reapply-erasures <administrator email>` so erased people stay erased.

## `db.app_settings`

Nothing to do for a person: it holds no personal data. An administrator changes it.

## `db.oidc_providers`

Nothing to do for a person: it holds no personal data. An administrator changes it.
