---
status: checked
check: erased-ids-test
version: 1.0.1
---

Erasing a person appends their id and the date to `ERASED_USER_IDS_FILE`; `users:reapply-erasures` erases again whoever the list names and a restore brought back, and the restore checklist of `docs/deploy.md` runs it. Tests cover both, with the list as a file the database refresh does not touch. Not covered: that the deployment mounts the file outside the container's disk and outside the database's volume, which `docs/deploy.md` says it must and the restore drill (`restore-drills` check) proves in practice.
