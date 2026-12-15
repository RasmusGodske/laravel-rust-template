---
description: The errors page - where this app's errors go, how to get access, what an error report carries, the outside check, who gets the alerts, and which scheduled jobs are watched and which are not worth it.
---

# Errors

Written for a person or an agent who has to find out where errors of this app go. Everything below is true of the template; the lines marked **set per project** are
filled in when a real deployment exists (they are setup values: they are on the project's list of secrets and setup values).

## Where errors go

- **Tracker:** Sentry (any Sentry-compatible tracker works). **Set per project:** the DSN, in `SENTRY_DSN`. Unset, errors are logged and nothing leaves the app.
  Project and organisation: write them here when the project exists: `<organisation>/<project>`.
- **How to get access:** ask the owner of the organisation in the tracker for a member invite; an agent connects its tool to the tracker with an
  auth token of its own, made in the tracker's settings (a read-only token is enough to read errors).
- **What reaches it:** every failure (a `5xx`, a panic) and whatever code passes to `laravel::report`. Expected outcomes (an expired link, a wrong
  password, invalid input, a missing page) are returned as `4xx` and never reach it; a test sends them and asserts nothing was reported.
- **What a report carries:** the status, where in the code it was raised, the message with emails, tokens and long numbers blanked, the build's
  version (`release`), the environment and the **actor id**. It carries no request body, headers, cookies or query string and no person's name
  or email: the report is built field by field from those few (`error_tracking/services/error_report_creation_service.rs`).
- **Known errors:** `known-errors.json`, each with `contains`, `why`, `who`, `until`. Until that date it is not reported; after it the error alerts
  again, and the `known-errors` check fails the build so the entry is renewed or removed on purpose.

## Who gets the alerts

**Set per project.** The tracker's alert rule for "a new issue" (and "an issue that came back") goes to the channel named here: `<channel>` read by `<who>`. The rule
is a new *group* once, not every occurrence. Until a real deployment exists this is not yet decided (see the coverage file
`nothing-fails-silently.new-errors-announced-once`).

## The outside check

`.github/workflows/uptime.yml` runs `harness/ci/uptime.sh` every five minutes: it asks `${PRODUCTION_URL}/health` (which touches the database) and, when it fails
three times in a row, opens an issue (and fails the run); when the app answers again the issue closes. It does nothing until the repository variable `PRODUCTION_URL` is set.

Honestly: GitHub's scheduler is not a separate provider from the code host, and its timer can be late by minutes. A project with users should also
put a check with a separate provider (a monitoring service, on another network) on the same address; the rule "an outside check alerts when the whole app is down"
is marked not-yet until one is set up.

## Scheduled jobs

Decided in `scheduled-jobs.json` (the `scheduled-jobs` check keeps it equal to `src/schedule.rs` and the workflows that have a schedule):

| Job | Decision | Why |
| --- | --- | --- |
| `retention` (daily) | watched | It keeps the promise on IP addresses; a job that stops silently breaks it. It checks in at the end of each run with `MONITOR_CHECK_IN_URL/<job>`. |
| `scheduled-scan` (daily) | not worth watching | A failing scan is a red run; one that never runs is caught by the next pull request. |
| `uptime` (every 5 minutes) | not worth watching | It is the outside check itself. |

**Set per project:** the monitor behind `MONITOR_CHECK_IN_URL` (any service that alerts when a check-in is missing, with a window a little longer than the job's period:
for `retention`, a little over a day).

## Setup values this page names

`SENTRY_DSN` (the tracker's key, secret), `MONITOR_CHECK_IN_URL` (the monitor's base address, secret: anyone with it can check in), `PRODUCTION_URL` (the repository variable
for the outside check, not secret).

## Backups

`backups:check` (every five minutes) fails loudly through the tracker when the newest database restore point is older than `BACKUP_MAX_AGE_MINUTES`, missing, or unknowable with nobody deciding who watches it; it checks in as the watched job `backups-check`. See [backups and restore](deploy.md#backups-and-restore).
