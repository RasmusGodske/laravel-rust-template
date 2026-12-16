---
status: checked
check: error-tracking-tests
version: 1.0.0
---

The report's `actor_id` tag is read from the request context, where `require_signed_in` and `resolve_bearer_actor` put the actor's id; a test asserts it arrives and is cut to the shape of an id. A job's context carries the id too. The route or job name is not in the context the framework gives a reporter: the report carries the place in code the error was raised (`location`) instead.
