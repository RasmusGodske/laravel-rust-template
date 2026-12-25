---
status: checked
check: log-events
version: 1.0.0
---

A log event's name must start with the module its line is written in (the check reads the file's path); a line cannot be named for another module. The module's own declaration is the call site, not a list in the module.
