---
status: checked
check: personal-data-register
version: 1.0.1
---

The `backups.database` entry of `personal-data-register.json` states the lifetime (`BACKUP_RETENTION_DAYS`, 30 by default, matching the provider's own retention) and what happens at its end, and the `personal-data-register` check fails when the entry has no retention. That the provider's setting really equals the stated number is a deployment fact the check cannot see: `docs/deploy.md` says to set them together.
