---
status: checked
check: ['known-errors', 'error-tracking-tests']
version: 1.0.0
---

A known error is skipped only while `until` has not passed (`KnownErrorQueryService`, tested on both sides of the date), and the `known-errors` check fails the build once a date is past, so the entry must be renewed or removed on purpose.
