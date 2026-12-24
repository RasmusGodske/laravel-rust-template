---
status: not-yet
version: 1.0.0
---

Not built, and it decides how the switch is stored: a value in the database (or a file) read at each request, each job and each tick takes effect at once; an environment variable read at start would need a restart and is the wrong shape. A setting read from the database at each use (the `app_setting` of the sign-in settings piece of the lift, once it is in) is the pattern to follow.
