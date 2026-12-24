---
status: not-yet
version: 1.0.0
---

Not built, and it decides how the switch is stored: a value in the database (or a file) read at each request, each job and each tick takes effect at once; an environment variable read at start would need a restart and is the wrong shape. A setting read from the database at each use is the pattern to follow (a service with a settings module reads its settings that way).
