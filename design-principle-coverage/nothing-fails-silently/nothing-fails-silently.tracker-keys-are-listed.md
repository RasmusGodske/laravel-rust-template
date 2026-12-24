---
status: checked
check: secrets-list
version: 1.1.1
---

`SENTRY_DSN`, `MONITOR_CHECK_IN_URL` and `PRODUCTION_URL` are on `secrets.json`; the `secrets-list` check fails the build when the configuration or a workflow asks for a name that is not on it, so a new tracker key cannot arrive unlisted.
