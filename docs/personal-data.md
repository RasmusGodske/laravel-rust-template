---
description: What the app keeps about people, why and for how long - the register, the test that sorts every database column, the deletion and export plans, expiry, and how backups fit.
---

# Personal data

Every place the app keeps personal data has one keyed entry in [`personal-data-register.json`](../personal-data-register.json): what is kept
(a kind of data, never a value), why, for how long and what happens at the end, and a step in the [deletion plan](deletion-plan.md) and the
[export plan](export-plan.md). The sections are database columns, files, outside services, logs and error reports, and backups.

## The columns, and the test that keeps them honest

Each database column is in `columns` with two answers: **personal** (`personal`, `may_contain` or `not_personal`) and **sensitive** (`true` with
`protection`: `hashed`, `encrypted` or `neither` and then `why`). A column that may hold personal data because people type into it says how
it is likely used (`use`). The sorting lives in the register, never in column comments (the test fails on a comment).

`tests/modules/support/personal_data.rs` migrates an empty database and lists every table and column of the result. It fails on a column the
register does not sort (and says which), on an entry naming a column that does not exist, and on an entry that lacks an answer. Adding a column:

1. Add the column; the test fails and names it.
2. Add it to `columns` with its two answers and its `place`. If it is personal, say in `places` the purpose, the period and what happens at the end.
3. If it is personal or may contain personal data, add steps to the deletion and export plans (the `personal-data-register` check fails until you do).
4. If it is sensitive, continue in [protected data](protected-data.md).

An id that only points at another table (a `user_id`) is **not personal** by itself: it identifies nobody without that table, and erasure blanks
that table. The test treats it as sorted like any other column.

## Expiry

Where a retention period exists, a job applies it: `auth:retention` (daily on the schedule; by hand: `auth:retention <administrator email>`) blanks IP addresses and browser info after `AUTH_RETENTION_DAYS` (90)
and deletes the sign-in log, sign-in attempts, factor uses and changes, spent links, old codes and challenges, and factors retired that long ago
after `AUTH_RECORD_DAYS` (365). A test sets the clock past each period and sees the data gone. The activity log is kept as the audit trail and holds
ids only: that is a decision a person owns (`not-yet` in the coverage files).

## Erasure and restores

Erasing a person (Users, Erase) replaces their name and email, deletes their sign-in methods and factors and revokes everything they hold, and adds their
id and the date to `ERASED_USER_IDS_FILE` (ids, never names). A backup is **never edited** to remove a person. Backups are short-lived instead, and
after a restore `users:reapply-erasures <administrator email>` erases again everyone on the list whom the restored database has back. The list must live outside the
database and its backups.

## Backups

The template runs no backups itself: they live outside the app, at the database provider or an operator ([deploy](deploy.md), Backups and restore). The `backups.database` entry states
their lifetime (`BACKUP_RETENTION_DAYS`, the shorter the better: a deletion is complete when the last backup that held the person expires), and a restore
drill proves `users:reapply-erasures` works (`restore-drills.json`).
