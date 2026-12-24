---
status: not-yet
version: 1.0.0
---

Not built. Ending running work at once needs a way to cancel a request or a job in flight; the framework gives none that is used here, and a job's own transaction would roll back when its process is stopped, which is the safe way to end it: this is the part to prove with a test when it is built.
