---
status: checked
check: known-errors
version: 1.1.1
---

`known-errors.json` entries must have `contains`, `why`, `who` and `until`; the `known-errors` check fails the build otherwise. The tracker's own ignore rules are not covered: the project does not mute in the tracker, it adds an entry here.
