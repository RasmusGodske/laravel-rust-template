---
description: Sends every real error (a 5xx failure or a reported one) to an error tracker with the build's version, the id of who was acting and where it was raised, and nothing personal; off until a key is set, and quiet about known errors until their end date. It also sends the check-in of a watched scheduled job to an outside monitor, so a job that stops running is noticed.
level: foundation
depends_on:
  - module: support/runtime/app_version
    reason: Every report carries the version of the build that raised it.
---

# Error tracking

Two things leave the app from here, both off until their setting is set: error reports (`SENTRY_DSN`) and the check-in of a watched scheduled job (`MonitorCheckInService`, `MONITOR_CHECK_IN_URL`: at the end of a run the job asks `<url>/<job key>`, and the monitor alerts when one is missing; see [scheduled jobs](../../../../../../../docs/errors.md)). Neither follows a redirect and neither can fail the request or the job that causes it.

`ErrorTrackingService::report` is registered once, in `src/app.rs`, as the framework's reporter for every failure. The framework reports only
failures (a `5xx` status) and what code passes to `laravel::report`; expected outcomes (an expired link, a wrong password, invalid input)
are returned as `4xx` and never get here.

- **Off until a key is set.** With no `SENTRY_DSN` nothing leaves the app. With one, a report is posted to the tracker's store endpoint
  in the background (a failing tracker never breaks a request).
- **What a report carries:** the error's kind (status and where in the code it was raised), the message with anything that looks like an
  email address, a token or a long number blanked, the build's `release` (from `app_version`), the environment, and the context the request
  already carries: the **actor id** (an id, never a name or an email). It carries no request body, no headers, no cookies, no query string
  and no user record: the report is built from those few fields only, so nothing else can slip in.
- **Known errors** are in `known-errors.json` at the repository root: a text the message contains, why it is left, who acts and a date until
  which it is not reported. After the date it alerts again, and the `known-errors` check fails the build on an entry without a reason or
  with a date in the past, so the list can only be a promise with an end.
- **Findable.** Where the tracker project is, who gets the alerts and how to get access are on the [errors page](../../../../../../../docs/errors.md).
