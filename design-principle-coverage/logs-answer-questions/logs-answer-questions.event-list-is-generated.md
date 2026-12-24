---
status: checked
check: log-events
version: 1.0.0
---

`docs/log-events.md` is written by `npm run log-events:generate` from every `log_event!` in `src/`, and the check fails when the file is not what the generator would write.
