---
status: review
lens: security
version: 1.0.0
---

The template runs no backups itself and holds no tool that edits one: the deletion plan and `docs/deploy.md` (Backups and restore) say a backup is never edited, and a person who was erased is erased again after a restore instead (`users:reapply-erasures`). A reviewer holds a project's backup tooling to it: nothing that rewrites a backup to remove a person.
