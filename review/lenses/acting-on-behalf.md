---
title: Acting on behalf
description: Every action has an actor, with a principal and a performer, and access is decided in one place.
triggers: ["src/modules/**/*.rs", "database/seeders/**", "src/modules/mcp_server/server.rs"]
---

# Acting on behalf

## Points

1. A service that changes or reads data receives an `Actor` as a parameter and uses it; it does not look the user up, and it does not default to a system actor to make a call compile.
2. The principal and the performer are used for what they mean: access is checked against the principal, and the log names the performer, so a token or an app is never recorded as the person.
3. A new entry point (handler, tool, job, command) builds or receives its actor in the one place that does so, and calls the on-behalf service, not the writer.
4. A job names its actor deliberately: a person, a service account, or the system actor with the job's own name; the choice matches whose access the work needs.
5. A new change worth tracing writes its activity entry in the same transaction, with an event declared in its own module and a payload of ids only.
6. Disabling and erasing are used for ending an account; nothing new deletes a user or service account, and anything that holds personal data is reachable by erasure.
7. Each rule is in its right home: ask "would the rule still hold if no person were involved?". Yes: a business rule, a `can_` function of the action's own service that the action runs first. No, it only limits who may act: the module's authorization service (`may_<verb>_any_<thing>` / `may_<verb>_this_<thing>`), which never checks sign-in.
8. A caller verified by a signature or a token (a webhook, a public link, an MCP client) acts as an actor of its own through an on-behalf service: the junction that verifies it resolves the actor, and no invented system user stands in.
9. An actor that is not a person is a stored row, created by its owner's creation service (or inserted by a migration with an authored key), never created the first time it is needed.
