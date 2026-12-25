---
description: How to answer "what do you have about me?", place by place, and in what shape it is handed over.
---

# Export plan

Hand the data over as JSON files, one per entry, to the person or to whoever asked on their behalf, after checking who they are.

One step for each entry of the [register](personal-data.md); the `personal-data-register` check fails when an entry has no step or a step has no entry.

## `db.users`

Read the person's row from `users` (id, name, email, admin flag, dates) and hand it over as JSON.

## `db.service_accounts`

Not about a person.

## `db.api_tokens`

List their tokens from `api_tokens` (label, expiry, last use); the hash is not handed over.

## `db.user_sessions`

List their rows from `user_sessions` (method, how it was proven, IP address, browser info, last seen).

## `db.sessions`

Their current session rows (`sessions` where `user_id` is theirs).

## `db.sign_in_log`

Their rows from `sign_in_log` (method, outcome, IP address, browser info, time).

## `db.sign_in_attempts`

Their rows from `sign_in_attempts`, if any are still there.

## `db.sign_in_methods`

Which methods they have (`password_sign_ins`, `magic_link_sign_ins`, `oidc_sign_ins`: provider and its id); never the password hash.

## `db.link_tokens`

Not handed over: hashes of single-use links, no content.

## `db.factors`

Their rows from `factors` (kind, name, added, last used, retired).

## `db.factor_uses`

Their rows from `factor_uses` (kind, outcome, IP address, time).

## `db.factor_changes`

Their rows from `factor_changes` (what changed, when, whether by someone else).

## `db.factor_secrets`

Which factor kinds they have set up; never the secret, the public keys are not about them.

## `db.activity`

The activity log of the person, as an administrator sees it (`/app/settings/users/{id}/activity`), exported as JSON.

## `db.mcp`

Their connected apps from `mcp_apps` (name, connected, last used).

## `db.dev_inbox`

Not in production.

## `db.cars`

Not about a person.

## `db.framework`

Search queued and failed job payloads for the person's id.

## `db.protected_data_rotations`

Not about a person.

## `files.none`

No file store.

## `outside.mail`

Ask the mail provider for the messages sent to the address.

## `outside.oidc_provider`

The provider's own export; the app holds only the provider and its id for the person.

## `outside.error_tracker`

Search the tracker for the actor id.

## `logs.application`

Search the log store for the actor id.

## `backups.database`

Backups are not searched: the export is taken from the live database.

## `db.app_settings`

Not about a person.

## `db.oidc_providers`

Not about a person.
