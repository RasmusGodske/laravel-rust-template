---
status: checked
check: no-personal-data-in-logs
version: 1.0.0
---

The `no-personal-data-in-logs` check fails on a log line with a field named token, password, secret, key, credential, authorization, cookie and the like. It reads names, not values, so a secret logged under another name passes.
