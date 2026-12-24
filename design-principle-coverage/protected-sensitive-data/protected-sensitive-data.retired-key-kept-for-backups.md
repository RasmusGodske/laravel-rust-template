---
status: review
lens: security
version: 1.0.1
---

`docs/deploy.md` (Backups and restore) and `docs/protected-data.md` say a retired key is kept at least `BACKUP_RETENTION_DAYS` after it stopped writing, and step 4 of the restore drill reads a value written under a retired key. Nothing in the repository can see the key store, so a reviewer asks, when a key is retired, for the date it may be destroyed.
