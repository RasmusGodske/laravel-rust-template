---
status: checked
check: dependency-exceptions
version: 1.0.0
---

An ignored finding lives in `osv-scanner.toml` (`reason` and `ignoreUntil`) or in the `ignore` list of `deny.toml` (a `reason` that says `until YYYY-MM-DD`). The `dependency-exceptions` check fails an entry without either. Today there are five, all dev-only npm packages, ending 2027-01-13.
