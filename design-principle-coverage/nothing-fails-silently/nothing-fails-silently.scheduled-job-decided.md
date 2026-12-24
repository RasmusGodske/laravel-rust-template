---
status: checked
check: scheduled-jobs
version: 1.1.1
---

Every job in `src/schedule.rs` and every workflow with a schedule is in `scheduled-jobs.json` as watched or not worth watching with a reason; the `scheduled-jobs` check fails on a job missing from the file and on an entry for a job that no longer exists.
