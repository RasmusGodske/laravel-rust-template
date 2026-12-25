---
description: "Settings that the deployment's environment, an administrator or a default can set, read one way: the environment first, then what was saved, then the default. A module declares a setting; this module keeps the saved value (a secret encrypted), says where a value comes from and whether the deployment set it, and writes a change in the activity."
level: platform
depends_on:
  - module: identity/actor
    reason: "Every action receives an Actor, defined there."
  - module: identity/user
    reason: "Whether an actor may see or change settings is the user module's call (admins)."
  - module: activity
    reason: "A change writes an entry in the same transaction, with the name of the setting and never its value."
  - module: support/runtime/action_check
    reason: "Every may and can question answers with an action check."
  - module: support/runtime/protected_data
    reason: "A saved secret is a protected column: it moves to a new key with the others."
  - module: support/runtime/translation
    reason: "The refusal is translated."
  - crate: inventory
    reason: "A module declares a setting where it lives, and the module that keeps the values finds the declarations."
---

# App setting

A small interface over a hidden mechanism:

- **Declare** a setting where it belongs: `inventory::submit! { AppSettingDeclaration { name, environment_name, default_value, secret, check } }`. The
  name is namespaced by its module (`sign_in.methods`).
- **Read** it: `AppSettingQueryService::read(name)` answers its value and where the value comes from (`Deployment`, `Saved` or `Default`), as `AppSetting`
  with `list()` and `is_on()` for the usual shapes. It is the system's own read, with no actor. `is_set_by_deployment(name)` says whether the deployment
  set it.
- **Show and save** it for an actor: `AppSettingQueryOnBehalfService::rows(names)` for a page (a secret only as set or not) and
  `AppSettingUpdateOnBehalfService::save_many(values)`. Admins only. A value that breaks its declaration's `check` saves nothing; a setting the deployment
  sets is never written; a secret given empty is left as it is.

**Order of reading**: a value in the environment that is not empty wins; else what an administrator saved; else the default. The environment is read once at
start (`AppSettingEnvironmentProviderService`, a service provider), from the declarations. The saved values are the table `app_settings`; a secret is in
`secret_value_encrypted`, encrypted with the application's key and registered with `protected_data`. A change is in the activity (the name, never the value).

No page and no card belong here: the module that declares a setting shows it where it fits (the sign-in settings, the OpenID Connect page).
