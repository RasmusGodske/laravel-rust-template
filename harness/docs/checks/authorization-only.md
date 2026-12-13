---
description: "The authorization-only check (R11): access is decided in `services/<module>_authorization_service.rs` and asked only by on-behalf services and MCP tools: its functions are `may_<verb>_any_<thing>(actor)` and `may_<verb>_this_<thing>(actor, &thing)` returning `ActionCheck`, never `bool`, never a `could_`/`can_` name, never a sign-in check; business rules are `can_<action>` functions returning `ActionCheck` in the base action service, which runs its own first; on-behalf services combine with `first_refusal`; view data carries `*_check: ActionCheck`, never a `can_*: bool`; base services and data views never ask authorization, nothing else reads the admin flag, and no public service takes a `User` as the one acting."
---

# authorization-only (R11)

**The build fails when:** access is decided in `services/<module>_authorization_service.rs` and asked only by on-behalf services and MCP tools: its functions are `may_<verb>_any_<thing>(actor)` and `may_<verb>_this_<thing>(actor, &thing)` returning `ActionCheck`, never `bool`, never a `could_`/`can_` name, never a sign-in check; business rules are `can_<action>` functions returning `ActionCheck` in the base action service, which runs its own first; on-behalf services combine with `first_refusal`; view data carries `*_check: ActionCheck`, never a `can_*: bool`; base services and data views never ask authorization, nothing else reads the admin flag, and no public service takes a `User` as the one acting.

## Why

Access decided in handlers, views and services drifts, and a bare yes or no leaves the page nothing to say. One authorization service per module says who may do what, as an action check with a reason; its scope is in the name (`any` for the button or tool list, `this` for one record); only on-behalf services and MCP tools ask it, base services stay the same whoever calls them, and the rules about the thing itself (`can_`) sit in the action service that runs them first, so no caller can skip them. Whether anyone is signed in is the route group's job, so a check here would be a second, drifting copy.

## How to fix

put the question in `<Module>AuthorizationService` as `may_<verb>_any_<thing>(actor) -> ActionCheck` or `may_<verb>_this_<thing>(actor, &thing) -> ActionCheck`; put rules about the thing itself in `can_<action>(&thing) -> ActionCheck` of the base action service and call `Self::can_<action>` first in the action; combine both in the on-behalf service with `ActionCheck::first_refusal`; give view data `<action>_check: ActionCheck`; leave sign-in to the route group.

## Where it lives

`harness/checks/authorization-only.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs authorization-only`.
