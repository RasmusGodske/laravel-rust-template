---
description: Who someone is, and the admin pages that manage users. A user has an id, a name, an email and an admin flag, and can be disabled or erased. It holds no password and knows nothing of how anyone signs in.
level: platform
depends_on:
  - module: support/runtime/web_areas
    reason: The card of the settings page links to the page of the list, found from its handler.
  - module: settings
    reason: The module hands the settings page its card, where it lives, so the page knows nothing of it.
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - module: activity
    reason: Each change writes an entry in the same transaction, and the actor-activity page reads what an actor did.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - module: identity/actor
    reason: Every action receives an Actor, defined there.
  - module: support/runtime/outbound_mail
    reason: Erasing a user removes what the fake mailer kept for their address.
  - module: support/runtime/protected_data
    reason: An administrator's commands read how many encrypted values use a previous key and move them to the current one; support knows no actor, so the question is asked here.
  - module: web_shell/breadcrumb
    reason: Its pages carry the breadcrumb trail type.
  - module: support/runtime/translation
    reason: The user pages and the activity page's headings and empty states are translated.
---

# User

A user is who someone is: id, name, email and a plain admin flag. There is no password, hash or
token here: sign-in methods are built on top of the user in the
[authentication](../authentication/README.md) module, each in its own table pointing at the user.

- Users are **disabled, never deleted**. A disabled user cannot sign in, and can be enabled again.
  Disabling revokes every session and token at once.
- **Erasure** (GDPR) disables the user and replaces name and email with a placeholder that holds
  only the id, so logs and activity still resolve to "erased user". It also deletes every sign-in
  method row, revokes everything and removes what the fake mailer kept for the address. It cannot
  be undone and keeps no backup of the old values.
- `services/user_authorization_service` is the only place that reads the admin flag. `may_*_any_user`
  asks about the actor alone, `may_*_this_user` about the actor and one user; both answer an
  `ActionCheck` with a `UserRefusalReason`. The last active admin cannot lose the flag, be disabled
  or be erased (`can_set_admin`, `can_disable`, `can_erase` of the action's own service).
- `UserIdentityService` is what sign-in uses before any actor exists: look up by email or id.
  `UserCreationOnBehalfService::register` creates a user for someone signing up or invited.
- The `UserQuery/Creation/Update/DeletionOnBehalfService` are what the admin pages and the personal
  settings page call; `UserQueryOnBehalfService::manage_actors_check` is the admin question other
  modules ask.
- There is no admin area and no admin middleware: the people and the machines are pages of the ordinary app under Settings (`/app/settings/users`, `/app/settings/service-accounts`, their cards on the settings page), and who may open one is the authorization service's say, as everywhere. The old `/adm` addresses redirect.
- **The list** (`/app/settings/users`, trail `Settings / Users`) has the shape of an index page, on the stock `IndexFrame`: a table (name, email, role, status as a mark with a word) with search, a filter for the role and one for the status, the count at the foot, one menu on each row (activity, two-factor, make or remove admin, enable or disable, erase: what the buttons on a row were) and an empty state for each case. **Inviting a user is a dialog over the list** (three fields, with a Cancel; on a phone it fills the screen), the older page (`/app/settings/users/create`) is still reachable by its address, **erasing asks once more** in a dialog that names what goes with it, and there is no back button anywhere. Both are the template's own screens, with nothing of a product in them.
- `handlers/web/` holds the admin pages for users (list, the page that invites, invite, make admin, disable, enable, erase,
  an actor's activity) and the personal settings page; `src/routes/web/app/users.rs` and
  `src/routes/web/app/profile.rs` mount them.
- **The list of erased people.** Each erasure appends the id and the date (never a name) to `ERASED_USER_IDS_FILE`. The file must live
  outside the database and its backups, on a volume of its own or copied away by the operator. After any restore run
  `users:reapply-erasures`: everyone on the list whom the restored database has back is erased again. See
  [the deletion plan](../../../../../docs/deletion-plan.md).
