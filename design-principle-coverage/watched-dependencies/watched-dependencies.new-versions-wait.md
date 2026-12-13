---
status: checked
check: pinned-dependencies
version: 1.0.0
---

Renovate's `minimumReleaseAge` is 14 days and the `pinned-dependencies` check fails a config that sets less. Security fixes are the exception (`vulnerabilityAlerts` sets no wait). npm's own release-age gate is on for everything except the owner's design-principles package (see `docs/design-principles.md`). Not shown: that Renovate honours it, which needs the app installed.
