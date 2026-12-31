---
description: How the app is built into one image, how it starts, how backups and restores are kept honest, and how a project keeps its harness up to date.
---

# Deploy, and keeping a project up to date

## The image

`Dockerfile` has three stages (the Vue build, the Rust release build, a small runtime) and makes one image
that runs as a non-root user. `/health` answers when the app and its database are up. The entrypoint runs
`migrate --force` before the server takes traffic, so a new version never serves with old tables.

CI builds the image on every pull request, starts it against a fresh Postgres and asks `/health`
(`npm run test:image` does the same on your machine). On every merge to main, `.github/workflows/image.yml`
builds and pushes it to the registry set by the CI variable `IMAGE_REGISTRY`. Where it runs is up to each
project.

Set in production: `APP_NAME` (the service's own name: without it pages, emails and the names of passkeys and authenticator entries say "Laravel", and the app says so at start), `APP_KEY` (made with `key:generate --show`), `APP_URL` (https, so cookies are `Secure` and
HSTS is sent), `DATABASE_URL`, and an error tracker if you use one (see [observability](observability.md)).

Also decide who must prove a second factor: `AUTH_SECOND_FACTOR` is `off` by default so a new project starts simple; set it to `admins`
or `everyone` before real people use the app. `AUTH_SESSION_DAYS` (30) and `AUTH_STEP_UP_MINUTES` (10) are the other sign-in rules; they
are explained in the [authentication module](../src/modules/identity/modules/authentication/README.md). The last administrator who loses every
factor is reset on the server with `factors:reset <email>`.

## Keeping the harness up to date

The template's own machinery (the checks, lint rules, `qa`, the dev scripts and the CI scripts) lives in
`harness/`. A project does not edit it; its own rules go in its own folders. `harness/VERSION` says which
release it is at.

```sh
TEMPLATE_REMOTE=https://github.com/RasmusGodske/laravel-rust-template npm run harness:update            # the newest release
TEMPLATE_REMOTE=https://github.com/RasmusGodske/laravel-rust-template npm run harness:update -- v0.3.0  # a given release
```

This replaces `harness/` with the release's, on a new branch `harness-update-<tag>`, in one commit, and
fails if anything outside `harness/` changed. Review it, then open a pull request. The address of the
template is read from the environment and is never written into the project.

## Backups and restore

Backups live **outside the app**, and the template names no provider. A project's database is a Postgres that can restore to any minute: a managed
one (point-in-time recovery), or later a self-hosted one run by an operator. (A self-hosted recipe with a Helm chart and object storage is parked; this
page is what any of them must satisfy.)

- **The database must offer restore to any minute** (continuous WAL archiving). Daily dumps alone are not enough: a deletion or a mistake at noon would
  lose half a day.
- **Backups live somewhere other than the database itself**: another account or storage, so losing the database or its account does not lose the copies.
  The encryption key is not in them or beside them (see [protected data](protected-data.md)).
- **How long they are kept is `BACKUP_RETENTION_DAYS`** (30 by default), set to what the provider keeps, and it is the lifetime in the
  [personal data register](personal-data.md): an erasure is complete that many days after it was made, because a backup is never edited to remove a person.
  Keep a retired encryption key at least that long too.
- **The age of the newest restore point is watched.** `backups:check` runs every five minutes and fails loudly, through the error tracker, when the newest
  restore point is older than `BACKUP_MAX_AGE_MINUTES` (60) or there is none. It reads `pg_stat_archiver`, which exists where WAL archiving is on. Some managed
  providers hide it: then the database cannot say, the command fails with that reason, and the project **uses the provider's own alert** on the age of the
  newest restore point and records that decision with `BACKUP_MONITORED_BY_PROVIDER=true`. On SQLite (development and tests) it does nothing.
- **A restore is tried on a schedule.** Every `interval_days` of `restore-drills.json` (90 by default), someone restores the newest backup into a separate
  database and adds a drill (date, who, result) to the file. Set `"in_use": true` there when the app runs for real people; from then on the
  `restore-drills` check fails the build when the last drill is older than the interval. A drill checks, in order:
  1. the restore point reached is the minute asked for (restore to a minute before a known write, and see it);
  2. the app starts against the restored database and `/health` answers;
  3. `users:reapply-erasures` erases again everyone erased since the restore point (see below), and says how many;
  4. `protected-data:status` passes, and values written under a retired key still read (the retired key is kept);
  5. `auth:retention` runs and the dev and sign-in flows work;
  6. how long the whole restore took is written down, so the next incident knows what to expect.

### Erased people stay erased after a restore

A restore brings back whoever was erased after its restore point. So erasing a person also writes their id and the date to the **list of erased people**,
the file named by `ERASED_USER_IDS_FILE`, and `users:reapply-erasures` erases again everyone it names whom the database has back.

The list is a file, not a table, because a table in the restored database would be rolled back with it. A file needs no provider, no extra service and no
network, holds ids and dates only (never names), and is appended in the same step as the erasure. Its one weakness is where it lives: a container's own disk is lost
with the container, and a file inside the database's own volume goes back with it. **The deployment must mount the file on storage that is neither** (a
persistent volume of the app, backed up on its own, or a path on the operator's host), and the personal data register says so. The simplest alternatives
all need a provider (an object store, a second database), so the file is the simplest home that works without one. It is tested: an erasure goes on the list, a person the list names whom the
database has back is erased again, and the list is a file the test database refresh does not touch.

### After a restore

Run, in this order, before the app takes traffic: `users:reapply-erasures`, `protected-data:status` (it must pass, or keep the old key), and
`auth:retention` (records past their period are blanked again). Then `backups:check` should be green within one run.
