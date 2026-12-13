---
status: checked
check: jobs-have-contexts
version: 2.0.0
---

The `jobs-have-contexts` check fails a job that invents a system actor for work nobody triggered: a job carries a context, which holds an optional actor, so a scheduled run has none. (A verified caller is different, and is the rule `verified-caller-is-an-actor`.)
