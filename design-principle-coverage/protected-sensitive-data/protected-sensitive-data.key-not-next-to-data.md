---
status: checked
check: protected-data
version: 1.0.0
---

The `protected-data` check fails on a key in the Dockerfile, `.env` not in `.dockerignore`, or a value for `APP_KEY` in the example environment. The database never holds the key; where backups are kept is a deployment fact.
