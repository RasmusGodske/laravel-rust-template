---
status: checked
check: release-version
version: 1.0.1
---

The next version is one more than the highest counter among today's tags, and a tag from a later day fails the run (`harness/release/version.mjs`, proven by its test); one release runs at a time (a concurrency group). Within a day more than 99 releases fail rather than break the store build number's order.
