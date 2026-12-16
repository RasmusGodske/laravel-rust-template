---
status: checked
check: error-tracking-tests
version: 1.0.0
---

The framework's reporter for every failure is `ErrorReporterService::report` (registered in `src/app.rs`); with `SENTRY_DSN` set it posts a report to the tracker, and a Rust test posts one through a faked sender and reads what was sent. What a test cannot show: that a real tracker project exists and receives it. That needs a person to create the project and set the key in production (see docs/errors.md).
