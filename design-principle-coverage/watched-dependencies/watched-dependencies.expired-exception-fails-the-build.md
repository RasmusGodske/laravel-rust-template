---
status: checked
check: dependency-exceptions
version: 1.0.0
---

The `dependency-exceptions` check fails an exception whose date has passed, and osv-scanner itself stops hiding the finding after `ignoreUntil`, so the build fails on both.
