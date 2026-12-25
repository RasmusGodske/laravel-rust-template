---
description: Service accounts, the principals of machines, and the admin pages that manage them. Each has its own identity and no email, and signs in with API tokens.
level: platform
depends_on:
  - module: support/runtime/web_areas
    reason: The card of the settings page links to the page of the list, found from its handler.
  - module: settings
    reason: The module hands the settings page its card, where it lives, so the page knows nothing of it.
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - module: activity
    reason: Each change writes an entry in the same transaction.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - module: identity/actor
    reason: Every action receives an Actor, defined there.
  - module: identity/user
    reason: Whether an actor may manage service accounts is the user module's call (admins).
  - module: web_shell/breadcrumb
    reason: Its page carries the breadcrumb trail type.
  - module: support/runtime/translation
    reason: The service accounts pages, including the one-time token text, are translated.
---

# Service account

A service account is its own principal, not a user: no email, no sessions, no admin flag. It acts
through API tokens (see [api_token](../api_token/README.md)). Like a user it is **disabled, never
deleted**; disabling revokes nothing by itself, but its tokens are refused while it is disabled.

- `services/` has the base services. Going out is the deletion service's (it disables), bringing
  an account back is the update service's.
- `ServiceAccountIdentityService` is what authentication asks before an actor exists: is the account
  there and enabled.
- **The list** (`/app/settings/service-accounts`, trail `Settings / Service accounts`) has the shape of an index page, on the stock `IndexFrame`: a table (name, status as a mark with a word) with search, the count at the foot, one menu on each row (make a token, enable or disable) and two empty states; the secret of a token just made is shown once above the table. **Creating one is a dialog over the list** (one field, with a Cancel; on a phone it fills the screen), the older page (`/app/settings/service-accounts/create`) is still reachable by its address, and there is no back button anywhere.
- `handlers/web/` holds the admin pages (list, the page that makes one, store, disable, enable); `src/routes/web/app/service_accounts.rs`
  mounts them. Making a token for an account is the api_token module's handler.
