---
status: checked
check: stale-updates
version: 1.0.0
---

Patch and minor proposals merge on their own once CI is green; a major waits for the maintainer, and the daily scheduled run (`stale-updates.mjs`) fails when a proposal has been open more than a week, so a waiting proposal cannot go unnoticed. It makes the wait visible; it does not make anyone answer.
