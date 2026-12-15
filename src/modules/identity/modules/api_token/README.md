---
description: API tokens, one of the ways a person lends out their access. A token has its own identity as performer and acts with the access of the user who made it. Service accounts sign in with them too.
level: platform
depends_on:
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - module: activity
    reason: Each change writes an entry in the same transaction.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - module: identity/actor
    reason: A token authenticates as an Actor, and every action receives one.
  - module: identity/user
    reason: A token stops with its user (disabled or erased), and admins manage tokens through the user module's authorization service.
  - module: identity/service_account
    reason: A token may belong to a service account, which must be enabled; the admin page that makes one shows the accounts.
  - crate: sha2
    reason: Only the hash of a token's secret is stored.
  - crate: hex
    reason: The hash is stored as text.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# API token

- A token's secret is shown **once**, when it is made. The database holds only its SHA-256 hash.
- Tokens **expire** (a number of days chosen when making it, at most a year) and can be revoked.
- A token made by a user acts with that user's access: the user is the **principal**, the token is
  the **performer**. A token of a service account has the account as principal.
- A token is refused when its user or service account is disabled, erased or gone.
- Revoking happens through the authentication module's single revocation service, which calls
  `ApiTokenDeletionOnBehalfService`.
- `handlers/web/create_service_account_token` is the admin action that makes a token for a service
  account; `src/routes/web/adm/service_accounts.rs` mounts it.
