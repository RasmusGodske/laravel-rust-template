---
status: checked
check: no-personal-data-in-logs
version: 1.0.0
---

The `no-personal-data-in-logs` check fails a `log_event!` (or `tracing`) line with a field named email, name, token, password and the like, and a log table with a personal column; a value that holds a name under another field name is not caught (review would).
