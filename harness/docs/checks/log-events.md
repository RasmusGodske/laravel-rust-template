---
description: "The log-events check (R38): a log line is written only with `log_event!`, named `<module>.<what_happened>` by a string literal that starts with the module the line is written in, unique, with its details as fields (no `{}` in the message); and `docs/log-events.md` is the list generated from them."
---

# log-events (R38)

**The build fails when:** a log line is written only with `log_event!`, named `<module>.<what_happened>` by a string literal that starts with the module the line is written in, unique, with its details as fields (no `{}` in the message); and `docs/log-events.md` is the list generated from them.

## Why

A log line that is a sentence with its details glued in cannot be found together with the others of its kind, and nobody can list what the app says. A name per kind of line, the details as fields and a list generated from the code make a log something people can ask questions of.

## How to fix

write the line as `log_event!(warn, "<module>.<what_happened>", detail = value, "a short message")` in place of `tracing::warn!`, give it a name no other line has, and run `npm run log-events:generate`.

## Where it lives

`harness/checks/log-events.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs log-events`.
