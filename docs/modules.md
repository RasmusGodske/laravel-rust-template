---
description: How code is laid out in modules, the surface a module shows, and where its frontend lives.
---

# Modules

Code is grouped by module under `src/modules/`, not by kind, and modules are grouped by domain: the deletion, serving and naming tests decide what is a module, what nests inside another and what is support. A module is a deep module: a
small public surface (`public/`) over private internals. The layout inside a module, role folder by role folder, is in [module layout](module-layout.md).

- `mod.rs` re-exports `public/`: the on-behalf services, data views, view and input structs, enums, events and
  errors. Models, services and internals are private submodules, so the compiler refuses a reach-in.
- `README.md` has frontmatter with a `description` and a `depends_on` list. Each entry names a
  module or a crate, with a reason.
- Support (`support/`) is for what several domains use without knowing any of them (a product user would not name it); what needs a domain's words or data lives inside that domain. A module under `support/` never depends on a module outside `support/`, and the `support` group is level foundation.
- Middleware is defined in a module's `middleware/` folder but applied only in `src/routes/`.
- Sub-modules live in `modules/` inside a module. Folders named `helpers`, `utils`, `common`,
  `shared` or `misc` are not allowed.

The frontend mirrors the tree by path:

- `resources/js/domain-components/modules/<path>/` holds the module's pure pages and components,
  and `generated/`, the TypeScript written from its Rust types.
- `resources/js/connected-components/modules/<path>/` holds the connected twins, which receive the
  props and own requests and navigation.
- `resources/js/stock-components/` holds the stock components: pure, domain-free building blocks, with their own tests, docs and
  ESLint rules (`lint/`). Read [its README](../resources/js/stock-components/README.md) before you change one.

Integration tests mirror the modules too: `tests/modules/<name>/` holds the tests of `src/modules/<name>/`, nested
modules nested the same way (`tests/modules/identity/modules/authentication/modules/sign_in_method/modules/password/`), with as many files
per module as it needs. All of it is one test binary (`tests/modules/main.rs` declares the tree), so it links once.
The `tests-mirror-modules` check fails on a test file at no module's path, or one nothing declares. Unit tests stay
inside the file they test.

Browser tests are Playwright specs, of two kinds (see [browser tests](../tests/browser/docs/README.md)). The tests of one page a module exposes live with the module, in the page's own folder: `tests/modules/<module>/browser/pages/<Page>/` (with its page object and its `smoke.spec.ts`, which every page has). A user flow clicks through the site from start
to end, within one module or across several, and lives in `tests/browser/<flow>.spec.ts`: adding a car and finding it in the
activity log is a flow, even though the car pages are one module's. The same check keeps both in place.

The sample module is [Car](../src/modules/car/README.md). The checks that guard this layout are in
[checks](checks.md).

## The tree

A module nests the modules that only serve it. `identity`, `mcp` and `web_shell` are domains; `plumbing` holds the technical modules nobody would name as part of the product.

```text
activity
car
identity
  actor
  api_token
  authentication
    factor
      authenticator_code
      email_code
      email_link
      passkey
    sign_in_method
      magic_link
      oidc
      passkey
      password
  service_account
  testing
  user
mcp
  app
web_shell
  admin
  app
  breadcrumb
  mobile
  public
support
  development
    typegen
  runtime
    action_check
    jobs
    backup_monitor
    job_monitor
    error_tracking
    outbound_mail
    protected_data
    secure_defaults
    translation
    web_areas
  testing
    mcp_client
    network_guard
```

## The levels, and who depends on whom

Every module README names its `level`; dependencies point down the levels, never up, and never in a cycle. Each nested module is checked on its own, by its full path.

### foundation

| Module | What it is | Depends on |
| --- | --- | --- |
| [activity](../src/modules/activity/README.md) | The activity log | identity/actor, support/runtime/action_check |
| [identity/actor](../src/modules/identity/modules/actor/README.md) | The Actor every action receives | nothing |
| [web_shell/breadcrumb](../src/modules/web_shell/modules/breadcrumb/README.md) | The breadcrumb trail every page carries in its typed props, built by the backend so it cannot drift from the routes. | nothing |
| [support](../src/modules/support/README.md) | Technical support no one would name as part of the product and that knows no domain - type generation, the network guard, test helpers, secure defaults, outbound mail and action checks - kept together, apart from the domains. | nothing |
| [support/runtime](../src/modules/support/modules/runtime/README.md) | What the running app needs from support: delete one of these and the app breaks | nothing |
| [support/runtime/action_check](../src/modules/support/modules/runtime/modules/action_check/README.md) | The one answer shape of every "may they" and "can it" question, allowed or a refusal with a stable reason key and a readable message, generated to TypeScript so the interface can hide or disable a control with the reason. | nothing |
| [support/runtime/backup_monitor](../src/modules/support/modules/runtime/modules/backup_monitor/README.md) | Says how old the newest database restore point is and fails loudly, through the error tracker, when it is older than the project allows or the database cannot say and nobody decided who watches | support/runtime/error_tracking |
| [support/runtime/error_tracking](../src/modules/support/modules/runtime/modules/error_tracking/README.md) | Sends every real error to an error tracker with the version, the actor id and where it was raised and nothing personal, off until a key is set; known errors with an end date | support/runtime/app_version |
| [support/runtime/job_monitor](../src/modules/support/modules/runtime/modules/job_monitor/README.md) | The check-in a watched scheduled job makes to an outside monitor at the end of every run, off until the monitor's address is set | nothing |
| [support/runtime/jobs](../src/modules/support/modules/runtime/modules/jobs/README.md) | Background jobs that carry a job context: who started them, when someone did. The machinery knows no identity | nothing |
| [support/runtime/outbound_mail](../src/modules/support/modules/runtime/modules/outbound_mail/README.md) | Sending email behind a small interface with a real and a fake implementation | nothing |
| [support/runtime/web_areas](../src/modules/support/modules/runtime/modules/web_areas/README.md) | The areas of the web app and their one URL prefix each, and the path of a route found from its handler | nothing |
| [support/runtime/protected_data](../src/modules/support/modules/runtime/modules/protected_data/README.md) | Keeping what the app stores encrypted rotatable - each encrypted column registers itself, a resumable re-encryption walks them to the current key, and a status says which values still use an old key before it is retired. | nothing |
| [support/runtime/log_event](../src/modules/support/modules/runtime/modules/log_event/README.md) | The one way to write a log line (`log_event!`): a stable name per kind of line, the details as fields; the list of every log event is [generated](log-events.md) | nothing |
| [support/runtime/translation](../src/modules/support/modules/runtime/modules/translation/README.md) | The app's own text in several languages: Fluent files in each module's `translations/` folder, read by the backend and generated to the frontend; see [translations](translations.md) | nothing |
| [support/runtime/secure_defaults](../src/modules/support/modules/runtime/modules/secure_defaults/README.md) | The response headers every response carries - content security policy, HSTS, no sniffing, referrer policy and no framing by other sites - applied once, globally. | nothing |
| [support/testing/network_guard](../src/modules/support/modules/testing/modules/network_guard/README.md) | Workaround for a framework gap: a service provider that installs the framework's HTTP fake when the application boots, so a test never makes a real call | nothing |

### platform

| Module | What it is | Depends on |
| --- | --- | --- |
| [identity](../src/modules/identity/README.md) | Who someone is and how they get in | nothing |
| [identity/api_token](../src/modules/identity/modules/api_token/README.md) | API tokens, one of the ways a person lends out their access | activity, identity/actor, identity/user, identity/service_account |
| [identity/authentication](../src/modules/identity/modules/authentication/README.md) | Proving who someone is and starting a session | identity/actor, identity/user, identity/api_token, mcp/app, activity, support/runtime/jobs, web_shell/breadcrumb, support/runtime/action_check |
| [identity/authentication/factor/authenticator_code](../src/modules/identity/modules/authentication/modules/factor/modules/authenticator_code/README.md) | An authenticator app (time-based codes, RFC 6238) as a factor - setting it up with a secret the person adds to their app, and checking the six digits it shows. | identity/actor, identity/user, identity/authentication, identity/authentication/factor |
| [identity/authentication/factor/email_code](../src/modules/identity/modules/authentication/modules/factor/modules/email_code/README.md) | Six-digit codes sent to the person's email as a factor | identity/actor, identity/user, identity/authentication, identity/authentication/factor, support/runtime/outbound_mail, support/runtime/action_check |
| [identity/authentication/factor/email_link](../src/modules/identity/modules/authentication/modules/factor/modules/email_link/README.md) | A single-use link sent to the person's email, as a factor and as what the magic-link method is built on | identity/actor, identity/user, identity/authentication, identity/authentication/factor, support/runtime/outbound_mail, support/runtime/action_check |
| [identity/authentication/factor/passkey](../src/modules/identity/modules/authentication/modules/factor/modules/passkey/README.md) | Passkeys as a factor - a key pair whose private half stays in the person's device and whose public half the server keeps. Registering one, proving one as a second factor or step-up, and finding who someone is from their passkey for a sign-in with no email. | identity/actor, identity/user, identity/authentication, identity/authentication/factor, support/runtime/action_check |
| [identity/authentication/sign_in_setting](../src/modules/identity/modules/authentication/modules/sign_in_setting/README.md) | How people sign in as settings: the deployment's environment first, then what an admin saved on the Sign-in page of Settings, then a default | identity/actor, identity/user, settings, activity, support/runtime/action_check, support/runtime/protected_data, support/runtime/web_areas, support/runtime/translation, web_shell/breadcrumb |
| [identity/authentication/sign_in_method](../src/modules/identity/modules/authentication/modules/sign_in_method/README.md) | The family of ways to prove who you are - password, magic link and OIDC | identity/authentication/sign_in_method/password, identity/authentication/sign_in_method/magic_link, identity/authentication/sign_in_method/oidc, identity/actor, identity/user, web_shell/breadcrumb, support/runtime/action_check |
| [identity/authentication/sign_in_method/magic_link](../src/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/README.md) | Signing in with a single-use link sent to the person's email | identity/actor, identity/user, support/runtime/outbound_mail, web_shell/breadcrumb, support/runtime/action_check |
| [identity/authentication/sign_in_method/oidc](../src/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/README.md) | Signing in with an OpenID Connect provider (Google, Authentik or any other OAuth server set in config) | identity/actor, identity/user, support/runtime/action_check |
| [identity/authentication/sign_in_method/passkey](../src/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/README.md) | Signing in with a passkey - a thin method over the passkey factor. The person needs no email and no password; one face, finger or device code counts as two factors. | identity/actor, identity/authentication, identity/authentication/factor, identity/authentication/factor/passkey, support/runtime/action_check |
| [identity/authentication/sign_in_method/password](../src/modules/identity/modules/authentication/modules/sign_in_method/modules/password/README.md) | Signing in with an email and a password, and setting or resetting the password | identity/actor, identity/user, support/runtime/outbound_mail, web_shell/breadcrumb, support/runtime/action_check |
| [identity/service_account](../src/modules/identity/modules/service_account/README.md) | Service accounts, the principals of machines, and the admin pages that manage them | activity, identity/actor, identity/user, web_shell/breadcrumb |
| [identity/user](../src/modules/identity/modules/user/README.md) | Who someone is, and the admin pages that manage users | activity, identity/actor, support/runtime/outbound_mail, web_shell/breadcrumb |
| [mcp](../src/modules/mcp/README.md) | The MCP endpoint, its own route space | identity/actor, identity/authentication |
| [mcp/app](../src/modules/mcp/modules/app/README.md) | How a person connects an MCP client | identity/actor, identity/user, web_shell/breadcrumb, activity, support/runtime/action_check |
| [settings](../src/modules/settings/README.md) | The page of settings for the whole service, a grid of cards for administrators; every card is handed over by the module whose settings it opens | identity/actor, support/runtime/action_check, web_shell/breadcrumb, support/runtime/translation |
| [app_setting](../src/modules/app_setting/README.md) | Settings that the deployment's environment, an admin or a default can set, read one way: a module declares a setting; this keeps the saved value (a secret encrypted), says where a value comes from and whether the deployment set it | identity/actor, identity/user, activity, support/runtime/action_check, support/runtime/protected_data, support/runtime/translation |

### feature

| Module | What it is | Depends on |
| --- | --- | --- |
| [car](../src/modules/car/README.md) | The sample module | identity/actor, activity, identity/user, support/runtime/action_check, mcp, web_shell/breadcrumb |
| [web_shell](../src/modules/web_shell/README.md) | The frame around every web page: one shell per kind of page, the message every page shares | identity/actor, identity/user |
| [web_shell/app](../src/modules/web_shell/modules/app/README.md) | The frame of the signed-in app: sidebar navigation and the user menu | identity/actor, identity/authentication, car, support/runtime/web_areas |
| [web_shell/mobile](../src/modules/web_shell/modules/mobile/README.md) | The frame of the phone's pages, which are web pages: a tab bar and, when signed in, the menu | identity/actor, identity/authentication, car, support/runtime/web_areas |
| [web_shell/public](../src/modules/web_shell/modules/public/README.md) | The frame of the pages anyone may open: no person, just the app's name | nothing |

### tooling

| Module | What it is | Depends on |
| --- | --- | --- |
| [identity/testing](../src/modules/identity/modules/testing/README.md) | Test helpers that know who someone is: a user who can sign in by password, and signing in | identity/actor, identity/authentication/sign_in_method, identity/authentication/sign_in_method/password |
| [support/development](../src/modules/support/modules/development/README.md) | Tooling only a developer uses while building the app, not while it runs for people or in tests | nothing |
| [support/development/typegen](../src/modules/support/modules/development/modules/typegen/README.md) | Workaround for a framework gap: registers the generator that writes the frontend's route functions and TypeScript types, and keeps what it writes in each module's own folder | nothing |
| [support/testing](../src/modules/support/modules/testing/README.md) | The application as an integration test builds it (testing environment, in-memory stores, fakes) and the mail helper tests share | support/testing/network_guard, support/runtime/outbound_mail |
| [support/testing/mcp_client](../src/modules/support/modules/testing/modules/mcp_client/README.md) | What a test needs to act as an MCP client: the OAuth flow by hand (register, authorize, trade the code for tokens) and one tool call | nothing |


## The routes tree

Routes are not in the modules. `src/routes/{web,api,webhooks,mcp}/` holds them, a barrel per kind and one file per domain, pointing at `public::handlers::<kind>` of the modules ([module layout](module-layout.md)). The phone's pages are web pages: `src/routes/web/mobile/`. The URL tree they form is in [paths](paths.md).

Next to the modules, `src/config` holds the app-wide settings (database, CORS, outside services) the Laravel
way: [config](../src/config/README.md). A setting only one module reads lives in that module.

How the app logs: [observability](observability.md).
How it is built and kept up to date: [deploy](deploy.md).
