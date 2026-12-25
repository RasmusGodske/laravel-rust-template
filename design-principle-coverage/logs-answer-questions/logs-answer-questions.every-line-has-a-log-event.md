---
status: checked
check: log-events
version: 1.0.0
---

Every log line is written with `log_event!`, which gives it a name (`<module>.<what_happened>`) as a string literal; the `log-events` check fails a direct `tracing` call outside the log_event module and a fixture shows it. The name is stable by convention: nothing stops a rename, which would break whoever searches the old one.
