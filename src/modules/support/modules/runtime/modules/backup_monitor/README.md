---
description: Says how old the newest database restore point is and fails loudly when it is older than the project allows, so a backup that quietly stopped is found by the app, not by the day a restore is needed.
level: foundation
depends_on:
  - module: support/runtime/jobs
    reason: The scheduled check is a context job, which has no actor.
  - module: support/runtime/error_tracking
    reason: A restore point that is too old, missing or unknowable is reported to the tracker.
  - module: support/runtime/job_monitor
    reason: The run checks in with the outside monitor, so a check that stopped running is noticed.
---

# Backup monitor

Backups live outside the app (see [deploy](../../../../../../../docs/deploy.md)); this module only watches that they keep arriving.
`backups:check` runs on the schedule every few minutes and asks the database for its newest restore point:

- **Postgres with WAL archiving:** `pg_stat_archiver.last_archived_time`, how far a restore to any minute reaches.
- **A database that cannot say** (a managed provider that hides it): with `BACKUP_MONITORED_BY_PROVIDER=true` the project has decided the
  provider's own alert watches it and the command says so and passes; without it the command **fails**, so the question is not forgotten.
- **SQLite** (development, tests): not applicable.

Older than `BACKUP_MAX_AGE_MINUTES` (60), or no restore point at all, is an error: it goes to the error tracker with the rest and the command exits
non-zero. The job checks in with the monitor on every run (`scheduled-jobs.json`). `BACKUP_RETENTION_DAYS` (30) is the lifetime the personal data
register states: an erasure is complete that many days after it was made.
