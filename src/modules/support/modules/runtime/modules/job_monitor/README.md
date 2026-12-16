---
description: The check-in a watched scheduled job makes to an outside monitor at the end of every run, so a job that stops running is noticed; off until the monitor's address is set.
level: foundation
depends_on: []
---

# Job monitor

A watched job (one that `scheduled-jobs.json` marks `watched`) calls `MonitorCheckInService::check_in(<job key>)` as its last step. It asks
`<MONITOR_CHECK_IN_URL>/<job key>`; the outside monitor alerts when a check-in does not arrive within a window a little longer than the job's
period (see [scheduled jobs](../../../../../../../docs/errors.md)).

- **Off until set.** With no `MONITOR_CHECK_IN_URL` nothing is sent.
- **Never the cause of a failure.** A monitor that cannot be reached is logged and does not fail the job. The request follows no redirect.
- The address is a secret (anyone with it can check in for the job): it is on the secrets list.
