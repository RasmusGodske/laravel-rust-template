---
status: not-yet
version: 1.1.1
---

The alert on a missing check-in lives in the monitor behind `MONITOR_CHECK_IN_URL`, which needs a real service. Closing it: create the checks for `retention` (window a little over a day) and `backups-check` (a little over five minutes), alerting the channel in docs/errors.md. `backups:check` itself fails loudly through the tracker when a restore point is stale, so a stale backup does not depend on the monitor; only a job that stopped running does.
