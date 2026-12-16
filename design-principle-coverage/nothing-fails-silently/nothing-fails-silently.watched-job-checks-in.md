---
status: checked
check: error-tracking-tests
version: 1.0.0
---

The only watched job, `retention`, calls `MonitorCheckInService::check_in` at the end of every run (`<MONITOR_CHECK_IN_URL>/retention`); tests show it pinging through a faked client when the setting is set and doing nothing when it is not. The check that a watched entry really calls it is review.
