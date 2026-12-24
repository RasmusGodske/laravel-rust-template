---
status: not-yet
version: 1.0.0
---

The framework puts a request id and the app version on every line of a request and of the jobs it queues (see the app_version module); there is no trace id of Proto's own across work started by other work, and no check that a line carries one.
