---
status: checked
check: dependency-records
version: 1.0.0
---

`dependencies.json` holds a record (why it is there, what was checked and when) for every direct dependency of `package.json`, `Cargo.toml` and `harness/syn-scan/Cargo.toml`, and the `dependency-records` check compares it with the real lists both ways. It checks that a record exists and says something, not that the "checked" claim is true: a reviewer reading a new dependency's pull request does that.
