---
status: checked
check: [error-tracking-tests, backup-monitor-tests]
version: 1.1.1
---

The watched jobs, `retention` and `backups-check`, call `MonitorCheckInService::check_in` at the end of every run (`<MONITOR_CHECK_IN_URL>/<job>`); tests show each pinging through a faked client when the setting is set (the backup check also when it fails) and doing nothing when it is not. That a watched entry in `scheduled-jobs.json` really calls it is review.
