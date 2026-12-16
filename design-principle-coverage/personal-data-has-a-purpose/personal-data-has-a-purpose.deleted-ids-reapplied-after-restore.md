---
status: checked
check: erased-ids-test
version: 1.0.0
---

Erasing a person appends their id and the date to `ERASED_USER_IDS_FILE`; `users:reapply-erasures` erases again whoever the list names and a restore brought back. A test covers both. Not covered: that the file survives a restore, which depends on where the project puts it (the docs say outside the database and its backups).
