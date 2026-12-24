---
description: "The one way to write a log line: `log_event!` names the kind of line (`<module>.<what_happened>`), takes its details as fields, and is the only call that writes to the log. The list of every log event is generated from the code."
level: foundation
depends_on: []
---

# Log event

The line itself is a `tracing` event; the macro adds the `event` field and nothing else.

Logs answer questions: a line says what was decided and what came of it, under a stable name, with its details as separate
fields (design principle `logs-answer-questions`).

```rust
log_event!(warn, "car.import_failed", car = %car.id, "the reason is on the car");
```

- **One way.** `tracing::info!`, `warn!` and the rest are not called directly outside this module; the check `log-events` fails
  the build on one. `log_event!` takes a level (`error`, `warn`, `info`, `debug`), a name as a string literal, then fields as `tracing`
  takes them, and optionally a short message last.
- **A name per kind of line**, `<module>.<what_happened>`: the first part is the module the line is written in, the second says
  what was decided or what happened, lowercase with underscores. Two lines never share a name.
- **Details are fields**, not words in the sentence: `car = %id`, not `"car {id} failed"`. The check fails a message that
  interpolates (`{...}`).
- **The list is generated.** `npm run log-events:generate` writes [docs/log-events.md](../../../../../../../docs/log-events.md) from every
  `log_event!` in the code; the check fails when the file is out of date, so the list cannot be written by hand or drift.
- **What a request or a job adds** (the request id, the app version, who started a job) is set once by the framework and the
  `app_version` and `jobs` modules, and reaches every line; nothing here repeats it.

What is not here yet, and is not claimed: a trace id across queued work, the actor and the trigger on every line, a rule for work
over many items. Their coverage files say `not-yet`.
