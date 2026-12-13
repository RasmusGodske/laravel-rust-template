---
status: checked
check: pinned-dependencies
version: 1.0.0
---

`renovate.json` proposes updates for cargo, npm, Dockerfiles and workflow steps on a weekly schedule, grouped by manager. The `pinned-dependencies` check fails when the config has no schedule. That Renovate really runs needs the app installed on the repository, which is a step for the project (not something the repository can prove).
