---
description: "The Sign-in overview in Settings: which sign-in methods are on and how people get an account, declared as settings and read through the app_setting module. Decides which methods are on; knows each method only through its registration in the sign-in registry; has no OpenID Connect inside."
level: platform
depends_on:
  - module: identity/actor
    reason: "Every action receives an Actor, defined there."
  - module: identity/user
    reason: "Whether an actor may see or change the settings is the user module's call (admins)."
  - module: identity/authentication/sign_in_registry
    reason: "The methods it lists, how each is switched on and which let a sign-up in are read from the registrations."
  - module: settings
    reason: "The module hands the settings page its card, where it lives, so the page knows nothing of it; the page's trail starts with the settings module's step."
  - module: support/runtime/action_check
    reason: "Every may and can question answers with an action check."
  - module: support/runtime/web_areas
    reason: "The card finds the page's address from its handler."
  - module: support/runtime/translation
    reason: "The page and its refusals are translated."
  - module: web_shell/breadcrumb
    reason: "Its page carries the breadcrumb trail type."
  - crate: inventory
    reason: "The module registers its card with the settings page at compile time."
  - module: app_setting
    reason: "The two settings of the overview are declared there and read and saved through it; where a value comes from and whether the deployment set it are its answers."
---

# Sign-in setting

The overview, and nothing about any one method:

- **Which methods are on from the start** is made from the registrations (`on_from_the_start()`): password, email link and passkey. What an admin has saved and what `AUTH_METHODS` says are kept as they are.
- **A method that is on may not work now** (the email link needs mail that is really sent, a passkey needs an https address): it says so with a reason in words (`works_now`), stays on, is not shown on the sign-in page, and the page of settings says why. A save that would leave no way in that works is refused with those reasons. A key the setting lists that no registered method has is ignored and said once in the log.
- **Two settings**, declared with [app_setting](../../../../../app_setting/README.md) and read and saved through it: `sign_in.methods` (`AUTH_METHODS`, default: the methods that are on from the start, see below; `none` for no ticked method) and `sign_in.sign_up` (`AUTH_SIGN_UP`, default `invite_only`). The environment wins, then what an admin saved, then the default; where a
  value comes from and whether the deployment set it are the app_setting module's answers.
- **The page** (`/app/settings/sign-in`, a card on Settings, admins only) shows the methods and how people get an account; what the deployment sets is greyed
  with "Set by the deployment" and the variable's name. A value that breaks its rule is shown on its field and nothing is saved.
- **A method is on by the setting, or by a rule of its own.** A ticked method (password, magic link, passkey) is switched on in `sign_in.methods`. A method that
  registers an own rule (`SignInRegistrySwitch::OwnRule`) in its registration is not ticked: it is on when its own rule says so (OpenID Connect: at least one provider is active), the
  overview shows whether it is on and links to its page. Saving no ticked method is refused while no such method is on, since nobody could sign in.
  A method with real settings has a page of its own, owned by its module.
- `SignInSettingQueryService::current()` answers how people sign in as it is now, with no actor: the sign-in pages and the methods ask it.

## The tree

```
app_setting                      declare a setting, read it, save it, ask whether the deployment set it
identity/authentication/sign_in_setting   the overview; decides which methods are on (uses app_setting)
identity/authentication/sign_in_method    the family: sign-in and sign-up pages, one door
   password · magic_link · passkey        a method each, as before (they ask `current()` whether they are on)
   oidc                                   owns its providers, pages, flow and links (uses app_setting, sign_in_setting)
```
