---
description: How the app logs, where errors go, and how a request's id and actor follow it into every log line and job.
---

# Observability

- **Structured logs.** `LOG_FORMAT=json` writes one JSON object per line (use it in production);
  `text` is for the terminal. `LOG_LEVEL` sets the level.
- **A request id on every line.** The framework gives each request an id, puts it on every log line
  that request causes (the `request` object in JSON, `request{id=..}` in text) and on the response as
  `X-Request-Id`. A job queued while handling the request carries the request's context with it.
- **The actor id, never the person.** `require_signed_in` adds `actor_id` to the request's context, so
  every log line and every job it causes says who acted by id. Names, emails, tokens and passwords are not
  logged: the `no-personal-data-in-logs` check fails on a log line with a field named like one.
- **Errors go to an error tracker, off until a key is set:** `SENTRY_DSN` (see [errors](errors.md): what a report carries, known errors, the outside check and the scheduled jobs). The traces below are separate:
- **Traces go to any OTLP endpoint set by an environment variable.** Set
  `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` (and `..._HEADERS`) to any OTLP endpoint, such as Sentry's, and
  the framework exports its traces and errors there with the request id. Unset, nothing leaves the app.
