---
description: The one answer shape of every "may they" and "can it" question, allowed or a refusal with a stable reason key and a readable message, generated to TypeScript so the interface can hide or disable a control with the reason.
level: foundation
depends_on: []
---

# Action check

Authorization services answer "may this person do it" and an action's own `can_` function answers "may it be done to this thing". Both return an `ActionCheck`: allowed, or a refusal. Code and tests compare the refusal's `reason_key` (`car.archived`); the interface shows its `message`, for example as the tooltip of a disabled button.

The module knows no domain. Each domain keeps its reasons in one enum in its own `data/` folder (`CarRefusalReason`) that implements `RefusalReason`.

- `ActionCheck::allowed()` and `ActionCheck::refused(reason)` make one.
- `ActionCheck::first_refusal([...])` is what an on-behalf service returns after asking the authorization service and then the action's `can_` function.
- View data carries the combined check (for example `update_check`); the page hides a control when an "any" check refuses and shows it disabled, with the message as its tooltip, when a "this" check refuses.
