---
status: not-yet
version: 1.0.0
---

Not decided yet. The template's server writes its log lines with `tracing` and has no log events, shared details or check of its own; how this rule is kept in Rust is a piece of its own (a way to write a log line and a check that keeps it, chosen for Rust). Until then no check or lens looks for it.
