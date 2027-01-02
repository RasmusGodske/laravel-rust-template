---
description: What changed in the template in each version, and how to bring a project that has drifted up to it. Written for a person or an agent reading it with the project open.
---

# Changelog

The template follows semantic versioning, because projects build on it: a patch changes nothing a project must do, a minor
adds something a project may take in, a major asks the project to change. Each entry says what changed, why, and **how to
catch up**, written so it can be applied to a project that has moved on from the template. The recipes have their own
versions and changelogs (`recipes/<name>/CHANGELOG.md`); this file only says when one moves. The project's `template-origin.json`
records the version it started from.

## 0.28.0

What saves every new project a day: two commands, each tried on a fresh copy by an agent that did not know them.

- **`npm run rename-sample -- <name>`** turns the sample (the cars) into the project's own first thing, everywhere: the module and every folder and file of it, and in the text of every file each identifier in its own style (`CarRow`, `car_id`, `carIndex`, `CAR_SUBJECT`, `/app/cars`, `car-index-cars`) and each sentence in words ("Create car"), with `a`/`an` right. The plural is guessed (`--plural` for an irregular one), the Danish words are replaced with `--da` and `--da-plural`, the sample's icon with `--icon`. It leaves the history (`CHANGELOG.md`), the checks' own fixtures (`harness/`), the generic component library and generated files alone, then formats, regenerates the TypeScript and the log-event list and rewrites the compile-fail messages where the tools are. `docs/starting-a-project.md` says what is left by hand (the sample's fields, the Danish words, `dev:reset`).
- **`npm run new-page -- <module> <name>`** adds a page with everything it needs, empty but valid: the handler, the data view and the view data, the route in the app's tree, the translations in both languages, the pure page with its fixtures and test, the connected twin, the browser test (page object and smoke test), the screenshot entry and a test that it opens. `qa` and the browser tests pass on it; the command says what is left (the purpose, the data, a link to the page).
- The header's action on a phone may drop under a long title (0.27.7): the sample's page object allows for it.
- *Catch up:* take `harness/rename-sample/` and `harness/new-page/` with their tests, the two lines in `package.json`, `docs/starting-a-project.md`, the rows in `AGENTS.md` and the link in `README.md`. A project that has already renamed the sample has no use for the first; the second works on any module that has web handlers (`handlers/web/mod.rs`) and a `public/mod.rs`.

## 0.27.8

Small things found by building a service on the template: a new repository starts green, a pipeline that runs on pull requests only can release, and a few guards and guides.

- **One policy for the dependency scan.** `npm audit --audit-level=high` had no ignore list, and with a fix held back by the 14-day release-age gate it contradicted the scan that does (`osv-scanner.toml`), so a new repository could fail `security` on its first run for two weeks. The scan reads the Rust crates and the npm lock files with the one ignore file; `npm audit` is gone from the `security` job. An *unmaintained* (or *notice*) advisory, which is no vulnerability, is told in the log and does not stop the build (`harness/ci/osv-findings.mjs`, with a test); any other kind does. The first-time-setup guide says what to do when `security` is red on a new repository's first run.
- **A pipeline that runs on pull requests only** is said once, in `.github/repository-settings.json` (`"pipeline": "pull_request_only"`); the secret-scanner check no longer asks for a `push:` trigger and `scheduled-jobs` no longer asks a workflow for its schedule then.
- **A release accepts a full CI run started by hand.** `release.yml` only took a green run whose event was `push`, so with a pull-request-only pipeline no release could pass. CI has `workflow_dispatch`, and `harness/release/ci-green.mjs` takes the newest full run (push or by hand), with its test.
- **A scheduled job can be run by hand to see it work.** Each job in Rust in `scheduled-jobs.json` names the command that runs it, and the check fails when it does not exist. The OpenID Connect session check had none: `./server oidc:session-check` runs it and says the counts.
- **A downloaded tool is pinned by checksum.** `cargo-nextest` came from `latest/linux`, piped into `tar`; `harness/ci/install-nextest.sh` pins the version and the checksum, and `pinned-dependencies` fails on a download that is unpacked or run as it arrives (`curl ... | tar`, `| sh`).
- **A proof of a check cannot be forged:** a paragraph in `docs/module-layout.md` and a compile-fail case (`PhantomData<()>` in a `pub(in module)` field; `#[non_exhaustive]` only seals against other crates and a `()` field trips `clippy::manual_non_exhaustive`).
- **The review's `deep-modules` brief** says a type a public service returns is published by necessity (the `module-shape` check requires it), so it is not "published with no caller".
- **`npm run qa` without `cargo`** says so once and stops, instead of failing every Rust step in no time.
- *Catch up:* take `harness/ci/osv-findings.mjs`, `install-nextest.sh`, `harness/release/ci-green.mjs` with their tests, the three changes in `.github/workflows` (`ci.yml`, `release.yml`, `scheduled-scan.yml`), `harness/ci/security-tools.sh`, `harness/lib/pipeline.mjs` and the changes in the three checks and their tests, `command` in every Rust job of `scheduled-jobs.json` (write a command for a job that has none), the paragraph and the compile-fail case, the lens line and the guard in `harness/qa.sh`.

## 0.27.7

Seven faults found by building a service on the template, each with a test that fails without the fix.

- **A response keeps its own `Content-Security-Policy`.** `add_security_headers` set the page policy with `with_header`, which replaced what a handler had set, so a route that serves a file (a picture, a download, a page someone else wrote) and sets the strictest policy (`sandbox; default-src 'none'`) got the policy of a page of the app. The headers are now set by `with_security_headers`, which leaves a policy that is already there.
- **A route that receives a file is a space of its own, with its limit written once** (`docs/paths.md`, rule 11). The framework refuses a body over 2 MB with a 413 before the handler runs; a service that allowed more said so and was silently wrong, and its test passed on the 413. The route-tree test lists the space (`Throttle` + `LimitBody`), its message names where the spaces are, and a test shows the 2 MB cap on a route that did not raise it.
- **`ListRow` draws a changed slot again.** When only the content of a slot changed (a badge with a level) the row kept showing the old content until the page was reloaded: its inner content was given neither the slots nor the props. The content now gets the row's slots forwarded, and a test replaces a slot's value without touching a prop.
- **`PageHeader` wraps on a phone.** The actions sat over the title on a narrow screen; the row wraps, with the actions at its end.
- **`LinkCard` no longer clamps its sentence to one line** in its compact (phone) form; a page that wants a clamp says so.
- **The rule that only authorization code looks at the actor sees `self.actor`** (`authorization-only`, R11): a data view that kept the actor in a field slipped through. The scanner names `self.actor` as the receiver of `self.actor.x`, the rule fixture breaks it, and the security view takes the person's id from their own row, through the on-behalf service.
- **The guest pages show that a request is on its way.** Sign-up, reset password and the second step could be pressed twice when the server was slow: `useRequestInFlight` (one composable, in the authentication module) holds the flag; `useGuestSend` and the second step both use it and return `processing`, and the pure pages take `processing`, each with a test. One word, `processing`, says that a request is on its way (as Inertia's forms do).
- *Catch up:* take `security_headers.rs` (and its unit tests), the rule and the allowed stack in `route_tree.rs` and the paragraph in `docs/paths.md`, the three stock components with their tests, the change in `harness/checks/authorization-only.mjs`, `harness/syn-scan/src/main.rs` and its fixture in `checks.test.mjs` (then fix what the rule now finds: a data view that reads `self.actor`), and the files of the guest pages (`SignUp.vue`, `ResetPassword.vue`, `SecondFactor.vue`, `useGuestSend.ts`, `useRequestInFlight.ts`, the pure pages and their tests).

## 0.27.6

Four small faults met when the template ran in a real deployment.

- **A provider that does not vouch for the address is told, and can be trusted for it.** A provider whose `email_verified` claim is not true (some providers' stock mapping always says `false`) made no account and linked none, and nothing said why. Now the log has `oidc.email_not_vouched` (a warning naming the provider), the provider's activity has an entry `oidc.email_not_vouched` (no address in it) for the administrator, and the person is told on the sign-in page that the sign-in did not vouch for their address and whom to ask. `OIDC_<KEY>_TRUST_EMAIL=true` makes a deployment's provider the authority for its people's addresses (a sign-in the company runs): its word is taken although the claim says `false`. Off unless set; an admin-added provider has no such option. An existing account with a password is still never linked by an address alone.
- **`oidc` named in `AUTH_METHODS` is one way in, not two.** `SignInSettings::is_the_only_way_in` counted a method named in the list and on by its own rule twice, so "go straight" never happened with `AUTH_METHODS=oidc`. Each method is counted once.
- **The container waits for a database that is not ready.** The entrypoint's `migrate` ran once and gave up, so a new service started with its database exited and was restarted several times. It now tries again (`MIGRATE_TRIES`, 30, every `MIGRATE_RETRY_SECONDS`, 2), says "database not ready, waiting" each time, and ends with a plain message after the last. Tested with a stand-in server.
- **`APP_NAME` unset is said at start.** Without it pages, emails and the names of passkeys and authenticator entries say "Laravel"; in production the app now logs `app_name.not_set` (a module of its own, `support/runtime/app_name`), and `docs/deploy.md` lists `APP_NAME` first among the settings.
- *Catch up:* the four edits (`oidc_sign_in_creation_on_behalf_service.rs` and its event, outcome, translation and the `trust_email` of the provider, `is_the_only_way_in`, `harness/docker/entrypoint.sh` and its test, the `app_name` module and its provider in `app.rs`), `secrets.json` and the docs.

## 0.27.5

A service whose people reach it by one address and whose agents reach its machine paths by another can say so.

- **`MCP_PUBLIC_URL`** (optional): the address an app (an agent in the cloud, say) reaches the machine paths by: the MCP endpoint, the OAuth token and registration paths and the metadata under `/.well-known`. Unset, the one address (`APP_URL`) does for both, as before. Set, the OAuth metadata and the `401` challenge name it for the resource, the issuer, the token and the registration endpoints; the **authorization page**, which a person's browser opens, stays at `APP_URL`, where people are.
- Why: `APP_URL` was the only address the metadata could be built from, so a service people reach only on a private network could not also be reached by agents on the internet. The two addresses are still one service: whatever puts the machine address in front of it (a door that lets only `/api/mcp`, `/api/oauth` and `/.well-known` through) is the deployment's.
- Test: with both addresses set, the metadata and the challenge name each where they belong; with one, nothing changes.
- *Catch up:* take `mcp/modules/app/config`, `OauthAddressQueryService` (and its two uses in `OauthMetadataQueryService` and `announce_resource_metadata`), the setting in `secrets.json`, and the README paragraph.

## 0.27.4

A person whose account was made with a password can connect the company's sign-in to it from their settings; the page that refused them said they could.

- **Security, Ways to sign in:** a way that can be connected lists what can be (`links` of `AuthenticationSecurityMethod`: a key, a label, whether it is connected, and where "Connect" goes). Each provider in use has a **Connect** button, or **Connected**. A registration gives them with `with_account_links` (`SignInRegistryAccountLink`); the Security page asks every registration and names none.
- **The way there and back:** `POST /app/settings/security/oidc/{provider}/link` (the page's token, so a link someone is led to follow does not start it) sends the person to the provider; the way back, at the sign-in callback, links the provider's id for them to **the user who started it in this browser** and starts no session. It is refused when the session's user is not the one who started it, when they have not proved it is them recently (the same step-up as changing a factor, `StepUpAction::ChangeFactors`), and when the provider's id is connected to another user: that is never moved. Nothing is matched by an address. The person comes back to Security, told that it worked or why not.
- Tests: connecting an account made with a password (which signing in at the provider alone does not take over), then signing in at the provider as that account; a GET and a visitor who is not signed in cannot start it; an id that is another user's stays theirs; a stale session is asked to verify first and is not sent to the provider; the page lists each provider with whether it is connected; the pure page offers Connect only where it may, and asks the connected page to POST.
- *Catch up:* take 0.27.3 first. Then `sign_in_registry_account_link.rs` and `account_links` of the registration, `AuthenticationSecurityLink` and `links` of `AuthenticationSecurityMethod` (and its filling in the Security data view), `CurrentSessionQueryService::user_of`, in the OpenID Connect module the link handler, `OidcLinkCreationOnBehalfService`, `link_user` of the pending login, the connecting half of the callback and its two outcomes, the route in `routes/web/app/security.rs`, the translations (`...oidc-link-*`, `...security-connect-account*`), and in the frontend the Connect buttons of `SecurityPurePage` and its `connectAccount` in `Security.vue`.

## 0.27.3

A person who is taken out of the company's sign-in no longer keeps working here for the whole life of their session.

- **The provider is asked from time to time.** The OpenID Connect sign-in asks for `offline_access` and keeps the refresh token a provider gives (new table `oidc_refresh_tokens`, owned by the OpenID Connect method, the token encrypted and registered as a protected column so a key rotation moves it). `OidcSessionCheckJob`, on the schedule every ten minutes, asks the provider with it about everyone not asked for `OIDC_SESSION_CHECK_MINUTES` (default 30; 0 turns it off). When the provider refuses the token the sessions the person started through OpenID Connect end (`UserSessionUpdateService::revoke_of_user_by_method`; a session started with a password stays), the token is forgotten and `oidc.session_ended` is written to the provider's activity. A provider that cannot be reached, or answers with an error of its own, decides nothing, and is asked again. A token is dropped, without asking, when the person has no session left through the provider, when the person is forgotten, and when the provider is removed.
- **What a provider must allow:** the `offline_access` scope and refresh tokens for the client. A provider that gives none is not asked about; disabling the person in the app still ends their sessions at once.
- Tests: a person the provider refuses loses their session, not yet due asks nothing, still let in keeps the session and replaces the token, no answer and a client set up wrong decide nothing; a provider with no refresh token keeps nothing.
- *Catch up:* take the migration `2026_12_31_000030_create_oidc_refresh_tokens_table`, the model, the services (`oidc_refresh_token_*`, `oidc_session_check_service`), the job and its line in `src/schedule.rs` and `scheduled-jobs.json`, `OidcRefreshGrantService` and the `offline_access` scope in the authorization code flow, `UserSessionQueryService::has_live_session_by`, the one call in the callback, `OIDC_SESSION_CHECK_MINUTES` (the OpenID Connect module's own `OidcSessionCheckConfig`) and `secrets.json`, the register entries in `personal-data-register.json`, and the new expected list in `tests/modules/support/modules/testing/compile_fail/a_job_without_a_context.stderr`.

## 0.27.2

A person sent to sign in from a link (the page an app opens to ask for their consent, a bookmark) goes back to that page after signing in, and not to the front door.

- **The page the person asked for is kept:** `require_signed_in` writes the address a signed-out visitor asked for (a GET inside `/app`) into the session before it sends them to sign in (`SignInIntendedService`, module `identity/authentication`). Every way of signing in goes on to it once the last step is done, including a provider's round trip and a second step: `SignInNext::SignedIn` carries it as `destination`.
- **Only an address inside the signed-in area is kept or used** (`/app` or below it, no backslash or control character, at most 2048 characters): a sign-in never sends a person to another site, whatever was asked. It is used once.
- Test: a visitor asks for `/app/oauth/authorize?...`, is sent to sign in, signs in, and arrives at that address; the next sign-in goes to the front door.
- *Catch up:* take `sign_in_intended_service.rs`, the `remember_the_requested_page` argument of `signed_in_or_redirect` in `require_signed_in.rs`, `SignInNext::SignedIn { destination }` (and `{ .. }` where it is matched) and the one line in `SignInFinishService::advance`.

## 0.27.1

A person who closes the browser's passkey window is not left with a button that loads for ever.

- **One place for the three uses (sign in, making a passkey, the second step):** `factorRequests.ts` asks the browser through `askTheBrowser`. A refusal is caught; the wait ends when a plain Cancel drops the request (an `AbortSignal`, which also drops the browser's own request) and when the time the options state has passed (`timeout`, five minutes from the server), because some browsers and password managers never answer when their window is closed. The answer says why it stopped (`stopped`: `refused`, `cancelled`, `timed_out`). `useWaitingForAPasskey` gives a page `waiting`, `cancel` and `run`.
- **What the person sees:** while the browser has not answered, the page shows `PasskeyWaiting` (module `identity/authentication`): that it waits, and a plain Cancel. A cancel is not an error: no red text, every way to sign in is back, and a second try works. A refusal or a time that ran out is said as "did not work", as before. On the sign-in page the passkey offered inside the email field comes back after a try that did not sign the person in.
- Tests: refused, never answers and Cancel, never answers and the time limit, a second try, for each of the three uses; and `tests/browser/passkey-window-flow.spec.ts`, which makes and uses a passkey in a real browser with a virtual authenticator and with a browser call that never settles.
- *Catch up:* a project that has the passkey pieces takes `factorRequests.ts` (`askTheBrowser`, `useWaitingForAPasskey`, the optional `how` of `makeAPasskey`), the `PasskeyWaiting` component with its two translations, and the `waiting`/`cancel` wiring of the three connected pages and their pure twins (`PasskeySignInPart`, `SecurityPurePage`, `SecondFactorPurePage`).

## 0.27.0

Email domains on OpenID Connect providers: an address on a domain a provider owns goes straight to it, and the sign-in page asks the address first.

- **A provider owns email domains** (`oidc_providers.email_domains`, a field on the provider's page, `OIDC_<KEY>_EMAIL_DOMAINS` for the deployment's providers). An address on one is sent straight to that provider by the method's `next_step` answer. The registration may answer `next_step(address)`; when some way that is on does, the sign-in page is **email first**: `POST /auth/sign-in/next` (limited per address, hashed in the cache, and per client) either sends the address to the provider or shows step two: the address kept in the session, "Use another email", and the ways that take it; otherwise email and ways stand on one page as before. A link that brings an address (`/auth/sign-in?email=...`) starts on step one with it filled in; reload and Back behave. One domain belongs to at most one provider; a page refuses a second owner. The answer depends on the domain and the configuration only, never on whether an account exists; a project that adds a rule of its own to it tells visitors whether an address has an account (the README says so).
- **A migration of its own** adds the column (`2026_12_26_000020_add_email_domains_to_oidc_providers`): the OpenID Connect method owns it, and deleting the method deletes it with its other files.
- *Catch up:* take 0.26.0 first. Then the column and its migration, its entry in `personal-data-register.json`, the provider's fields, services and page (`email_domains`), the registration's `next_step` (`with_next_step`) and the family's step (`sign_in_next`, its route, `SignInMethodNextQueryService`), the page's `email_first`, `email` and `email_hint` and the email group's two steps, and the tests; run `npm run types:generate` and `npm run log-events:generate`. A project that never sets a domain changes nothing on the page.

## 0.26.0

The sign-in page is made of the sign-in methods themselves, and shows only what works.

- **The page is a list of ways, not a boolean for each method.** `SignInMethodSignInViewData` has `ways` (each `{ key, group, order, data, fills_email_field }`: a method is a way only while it is on **and works now**), `nothing_works_message` and `sign_up_check`; the fields `password`, `magic_link`, `passkey` and `method_buttons` are gone. A method's own data for its part of the page is what its registration's `page_data` answers.
- **The frontend finds each method's part by key in the method's own folder** (`connected-components/.../modules/<method>/signInPart.ts`, a `defineSignInPart({ key, component, parse })`), and the pure part and its data reader in the same method's folder of `domain-components`. The page and its email group (`SignInEmailGroup`, which owns the address field) place the parts they are given by group (`one_press`, then a line "or with your email", then `email`) and name no method. A way whose key has no part, or whose data the part cannot read, is shown as a message, never a blank; a Rust test checks that every registration with a part has its `signInPart.ts`.
- **Sign-up and the phone's sign-in page are made of the same registrations.** A method says what its part of the sign-up page needs (`with_sign_up_page`; the password's field and its length) and whether it has a part on the phone (`on_the_phone()`); both pages get `ways` and find the parts in the method's folder (`signUpPart.ts`, `signInPart.ts`), so the family names no method there either, and `password: bool` is gone from both. The sign-up form sends what its parts hold under the names the server's form takes (`password`).
- **Layout:** the ways of one press first (providers, passkey), then the email, the password with "Forgot password?" beside its label and a full-width Sign in, and the email link as a quiet link below it (the first way of the email group has the main button; alone, the email link has it). An empty group and its line are gone; no way that takes an email means no email field. Every page for a guest stands in one card on the app's light background, the service's name at its top-left on the title's edge (on a phone the card fills the width); each one-press way has an icon of its own, a visible border, providers before the passkey; the email link says "instead" under a password; no star on Email while Password has none. At 1280 and 390 (pictures in `docs/ux/2026-12-26-sign-in-page/`).
- **Only what works is shown.** A method says whether it works now and, if not, why in words (`works_now`): the email link needs mail that is really sent (`OutboundMailService::delivery()`: the fake driver keeps it in the development inbox, a real mailer sends it, `MAIL_MAILER=log` only writes it), the passkey needs an https address (or the machine's own); "Forgot password?" goes with the mail. A method that is on but does not work stays on, is not shown, and the Sign-in page of Settings says so and why, directly under its own line. Saving a setting that leaves no way in that works is refused with the reasons; if the environment leaves none, the sign-in page says so plainly ("Nobody can sign in right now. Ask the person who runs this service.": a guest reads no variable name) instead of being empty, and the log names the variable and the reasons (`sign_in_method.no_way_to_sign_in`). The development inbox counts as mail that arrives only where the app does not run in production.
- **The default has the passkey in it** (`password,magic_link,passkey`, made from the registrations that say `on_from_the_start()`): a project that never set `AUTH_METHODS` and never saved the setting now offers passkeys, **and shows the email link only where mail arrives**. What an admin has saved, and what `AUTH_METHODS` says, is kept as it is. `AUTH_METHODS` and `AUTH_SIGN_UP` keep their names.
- **Passkeys:** a new passkey is made as a discoverable credential (`residentKey: required`) when the caller says it is to sign in with (`discoverable` in the options request; the Security page says it while passkeys are a way to sign in; the factor knows nothing of the sign-in methods), so it can be found with no address typed; it still counts as two factors only with user verification, as before. A passkey made earlier (`preferred`) may not be found without an address typed on a hardware security key; most phones and keychains kept it discoverable; nothing recorded which. Where a passkey is made, the dialog says what it can be used for here. Passkey sign-in has an option the browser offers beside the address (`autocomplete="username webauthn"`, a conditional request dropped when the button is pressed or the form is sent); a way says it can fill the email field with `filling_the_email_field()`, and the email group does not know the passkey.
- **The sign-in page does not show whether an email has an account:** every failure answers alike.
- *Catch up:* take 0.25.0 first. Then take the page and its parts (`sign_in_method`'s `SignIn.vue`, `signInParts.ts`, `SignInPurePage`, `SignInEmailGroup`, `lib/signInPart.ts`, and the part of each method you have), the registration's new questions (`group`, `works_now`, `page_data`, `with_sign_up_page`, `on_the_phone`, `fills_email_field`) in each method's registration, `OutboundMailService::delivery()`, the settings overview with `why_not_working`, and the passkey's `residentKey`; run `npm run types:generate` and `npm run log-events:generate`. A project with a method of its own gives its registration a `page_data` and a part under its own folders (`signInPart.ts` with the key it registers under). A project that wants the old default writes `AUTH_METHODS=password,magic_link`.

## 0.25.0

One registration per sign-in method. No change on the sign-in page; what changes is who knows which methods exist.

- **A method registers once.** `SignInMethodRegistration` (module `identity/authentication/sign_in_registry`, new) replaces `SignInMethodButtonHook` and `SignInSettingMethodHook`. A method's own module submits it with `inventory::submit!` (`SignInMethodRegistration::new(key, order, switch, setting)` and `with_*` for what it answers: buttons and going straight, what a new account gets, erasing a user, a credential of their own). The settings overview, the sign-in page, creating a user (first admin, sign-up, invitation, `admin:create`), erasing a user, linking by email and the Security page ask the registrations and name no method; `SignInMethodDeletionService`, `SignInMethodQueryService` and `RegistrationCreationService` no longer name password, magic link or OpenID Connect, and the module `sign_in_method` no longer depends on them.
- **A session records the method by its registered key.** `AuthenticationSignInMethodKind` is no longer an enum (`Password`, `MagicLink`, ...) but a key made with `AuthenticationSignInMethodKind::named("password")`; a stored name whose method is not registered is not shown. The Security page lists the ways to sign in, and names each session's method, with the label and description the method registers (they moved to the method's own translations: `...-method-label`, `...-method-description`); the words of the email link and single sign-on there are the ones the settings page shows.
- **The default of `sign_in.methods` is made from the registrations.** A ticked method says it is on from the start (`on_from_the_start()` in its registration); password and email link do, as the fixed default `password,magic_link` said before, so nothing changes. For this `AppSettingDeclaration::default_value` is a function (`fn() -> String`) instead of a `&'static str`.
- **A key in `AUTH_METHODS` or in the saved setting that no registered method has** (its module was deleted) is ignored and said once in the log (`sign_in_setting.unknown_method_ignored`, with the name of the variable, or of the saved setting), never a crash and never a silent lock-out: if nothing else is on, the page of the day says what it says for any other state.
- **Each method's table has a migration of its own** (`password_sign_ins`, `magic_link_sign_ins`, `oidc_sign_ins`), so that deleting a method deletes its table with it. The tables left the one migration that made them (`create_authentication_tables`), and each new migration makes its table only when it is missing: a project that ran the old one keeps its tables and rows, and a new project gets them from the new files. A test runs both ways, from an empty database and from one that already has the tables and no record of the new migrations.
- **The review follows what it was built to follow (the template's own tooling, `harness/review` and `REVIEW.md`).** Main merged into a branch is not part of a round (only files that are also in the change's own diff against main are read again); a final pass's blockers are in the state of the comment, so the next push can name them with `fixes <id>`; a short id (`fixes tests-1`) is read when it matches exactly one open finding, and when it matches none or several the comment says so; a fix's own tests, pictures, records and translations, and a helper the fixed code names, go with the fix and do not restart the round; a should-fix whose skip a round accepted is not made a blocker again without saying what is new. Each has a test in `harness/review/review.test.mjs`.
- *Catch up:* a project that never added a sign-in method of its own and declared no setting of its own: take the registry module, the registrations in the four methods, the changed `sign_in_method`, `sign_in_setting` and `authentication` files, the three new migration files and the shortened `create_authentication_tables`, the Security page (`sign_in_methods` is a list of `{ key, label, description }`, a session row has `method_label`), and run `npm run types:generate` and `npm run log-events:generate`. **A project that has already migrated does nothing more**: the migrations skip a table that exists, and what its database holds is not touched. A project with a setting of its own writes `default_value: || "x".to_owned()` where it wrote `default_value: "x"`. A project with a method of its own (the mobile app recipe's device key, say) replaces its `SignInSettingMethodHook` and `SignInMethodButtonHook` by one `SignInMethodRegistration` in its module, drops its line in `SignInMethodDeletionService`, its variant in `AuthenticationSignInMethodKind` (use `named("<key>")`), its labels from `authentication/translations` (move them to the method's own, as above) and gives its table a migration of its own. A project that keeps the review scripts takes `harness/review/{fan-in,plan,rounds,run}.mjs`, the fixture and test, and the words of `REVIEW.md` from the template.

## 0.24.1

The Uptime workflow starts no runner until there is something to ask.

- **The `health` job of `.github/workflows/uptime.yml` has `if: vars.PRODUCTION_URL != ''`.** It used to start a hosted runner every five minutes and do nothing until `PRODUCTION_URL` was set: a billed minute each time in a private project. Now the job is skipped without a runner. The scheduled scan has work every day, so it is unchanged; no other scheduled job in the template waits for a setting.
- *Catch up:* a project that has the workflow adds `if: vars.PRODUCTION_URL != ''` under the job's `name`. Nothing else changes.

## 0.24.0

A question on the list of UX decisions: `one-time-secret-display`.

- **`one-time-secret-display.just-made`:** a secret made a moment ago (an API token, a service account's token) is shown in a dialog of its own: the whole secret, a Copy button, a sentence that it is shown once, Done; it stays until closed. **`one-time-secret-display.already-shown`:** once shown it is never shown again; the list shows its name, when it was made and when it ends, and a way to revoke it. The Security pages follow both and name them.
- It is a starting list like the rest: a project may change an answer there and nowhere else. The service accounts page still shows a new token in a banner without a Copy button; it follows the list when that page is next changed.
- *Catch up:* add the question to `uxDecisions.ts`, run `npm run ux-decisions:keys`, and name the keys on the pages that show a secret.

## 0.23.0

The Security pages, one page per job, and the guest forms that keep what was typed. A first part of the later lift; what is not in it is listed at the end.

- **Sign-in and security is a page of cards, one card for each job** (sessions, API tokens, connected apps, ways to sign in and two-step verification), each job its own page with its own address: a table that grows by pages (rows on a phone), small lists as rows in a card, every setup and every revoke in a dialog or a question that is titled with the thing (`Revoke the token "ci"?`), and a failed answer said in the dialog that asked, not above the page. The shared answer of the sign-in factors is a `problem` beside `status` (`WebShellSharedViewData`).
- **A failed send keeps what was typed:** the sign-in, sign-up and new-password forms are sent with `useGuestSend`, so a wrong password empties only the password, not the email.
- **Stock:** `ListRow`/`RowList` (rows in a card), `When` and `formatWhen`/`formatDuration` (one way to show a time and a length), `usePagedRows` (a long list a page at a time); `FormDialog` takes `v-model:open`, `submitLabel`, `cancelLabel` and `processing` and holds the form itself (the slot form of 0.19.0 still works); `PageHeader` puts the title and its action on one row and the description under them at the full width (it was squeezed in a narrow column beside the button on a phone).
- **On a phone** the sessions, tokens and apps are rows that say every fact (the table was cut off), and the cards of Security and Settings are compact rows (`LinkCard` takes `compact`).
- **UX decisions:** a confirmation is titled with the thing (`Erase Alma Larsen?`, `Remove Company login?`), the provider's button says **"Create provider"** (`new-thing-wording.made-now`), a page whose own header names it does not name it a second time in the bar on a phone (Personal settings).
- *Not in this version yet:* a page for one user with tabs, a number field for the model year, the same formatter everywhere dates and numbers are shown, the tooltip of the sidebar toggle, the review's UX lens.
- *Catch up:* take the Security page and its handlers, views and tests, `useGuestSend` and the three guest pages, the stock pieces above, and the `problem` shared prop (`web_shell`); then `npm run types:generate`.

## 0.22.0

Sign-in settings: a settings module, the Sign-in overview, and OpenID Connect with a list of providers: the template's sign-in works out of the box for the common setups with settings alone, and each setting is looked up in a fixed order. Nothing of any vendor is in it.

- **A new module `app_setting`:** a module declares a setting (`inventory::submit! { AppSettingDeclaration { name, environment_name, default_value, secret, check } }`); reading it (`AppSettingQueryService::read`) takes **the deployment's environment first** (the screen then shows it greyed, as set by the deployment), **else what an admin saved** (a secret encrypted, a protected column), **else the default**. It hides the environment, the table, the encryption, the "set by the deployment" flag and the activity entry.
- **Sign-in in Settings** (`identity/authentication/sign_in_setting`, a card on the Settings page, admins only): which methods are on and how people get an account, each with the variable that sets it named when the deployment sets it. A method with settings of its own is linked only while it is on. Each method (`password`, `magic_link`, `passkey`, `oidc`) registers itself with the overview (`SignInSettingMethodHook`) and the sign-in page asks the methods for their buttons (`SignInMethodButtonHook`), so deleting a method's module leaves the others as they were.
- **OpenID Connect** (`sign_in_method/oidc`, the standard, not a product: Authentik, Keycloak, Google, Okta): a list of providers, each on its page, each with an **Active** flag (OpenID Connect is not a method to tick: it is on when at least one provider is active); a person's account is made at their first sign-in (verified email, name from the provider), admin follows the provider's admin group, and an existing account with the same verified email is linked. Authorization code with PKCE, state, nonce and verifier in the session; the issuer's endpoints must be its own origin over https (outside development); the ID token is checked for issuer, audience, expiry and nonce.
- **Providers set by the deployment:** `OIDC_PROVIDERS` is a comma list of short keys you choose (`staff,partners`; **never rename a key once people have signed in with it**), each with `OIDC_<KEY>_NAME`, `_ISSUER`, `_CLIENT_ID`, `_CLIENT_SECRET`, `_GROUPS_CLAIM` (default `groups`) and `_ADMIN_GROUP`; a secret may be `OIDC_<KEY>_CLIENT_SECRET_FILE` naming a mounted file. `OIDC_GO_STRAIGHT` (also a setting of the module) sends the sign-in page straight to the one provider when it is the only way in. The framework's named providers are gone: a provider is an issuer. `AUTH_METHODS` and `AUTH_SIGN_UP` work as before.
- **The pages of this version follow the list of UX decisions** (0.19.0's, a starting list): the actions of a row are one button that says "Actions" (`ActionMenu` no longer draws three dots; a project that used it gets the word and the chevron, and may pass its own `label`), "Create service account" and "Invite a user" are dialogs over their lists with a Cancel (their older pages are still reachable and are on the old-files list), the providers' row has an "Open" button (on a phone too) and removing a provider is in its page's Actions menu, erasing a person asks first in a dialog that names what goes with it, and Users, Service accounts and the providers are rows on a phone. Pictures in `docs/ux/2026-12-25-pages-on-the-list/`; the pictures of sign-up, second factor, magic link and reset password of `docs/ux/2026-12-24-page-shapes/` are redone.
- Migrations `app_settings` and `oidc_providers`; both in the personal data register and the plans; the secrets check also reads `environment_name:` in a declaration.
- *Catch up:* take the three modules' folders (`app_setting`, `sign_in_setting`, `oidc`), the registrations in the other methods, the sign-in data views and handler, the two migrations, the routes (`sign_in_settings.rs`, `sign_in_oidc.rs`), `secrets.json`, the register and the two plans, and the screenshot entries. A service that wants no OpenID Connect deletes the `oidc` folder; one that wants no sign-in settings page deletes `sign_in_setting` and keeps its environment variables.

## 0.21.0

Page shapes: a form page, a detail page and the guest pages are built on shared frames, held against the UX principles, with the pictures kept in `docs/ux/`.

- **Stock patterns `FormPanel`** (the card of a form: the fields, one primary button at the foot, `processing` so it cannot be pressed twice, no Cancel: the trail above is the way out), **`DetailPanel`** (the facts of one thing as label and value, a row with no value left out, a slot per value) **and `GuestFrame`** (the frame of the pages a person sees before they are signed in: sign in, sign up, two-factor, consent). With `IndexFrame` they are the page shapes of a service: list, form, detail, settings (cards) and guest.
- **The template's pages moved onto them:** the car form and the car page (the model pages: copy these), the invitation of a user, making a service account, personal settings, the security page, a person's two-factor page, and the guest pages. Every free-text field has a hint that says what a valid value looks like; Cancel is gone from every form.
- The tables scroll inside their panel on a phone; `npm run screenshot -- <path> out.png --phone` takes a picture on a phone.
- `docs/ux/` keeps the pictures of a UX pass (the first: after-pictures of the pages above, desktop and phone).
- *Catch up:* take the three stock patterns, rebuild each form page of yours on `IndexFrame` + `FormPanel` and each detail page on `IndexFrame` + `DetailPanel` the way the car pages are, and put the sign-in pages on `GuestFrame`.

## 0.20.0

Logs answer questions, for Rust: `log_event!` and a check that keeps it (the logs-answer-questions principle of design-principles 7.17).

- **A new module `support/runtime/log_event`:** one way to write a log line, `log_event!(level, "<module>.<what_happened>", field = value)`; the macro adds the `event` field to a `tracing` event and nothing else. A name per kind of line; details are fields, not words in the sentence.
- **The check `log-events`** fails a direct `tracing::info!`/`warn!`/... outside the module, a name that is not `<module>.<what>`, a name used twice, and a message that interpolates; and `docs/log-events.md`, the list of every event, is **generated** (`npm run log-events:generate`) and the check fails when it is out of date. The template's own log lines (app version, job monitor, backup monitor, error reports, jobs, translation, protected data) now use it.
- **Coverage:** the rules this makes true (declared by its module, details in fields, every line has a log event, only declared events, people by id only, and the other ones it keeps) are `checked`; what it does not do (a trace id across queued work, the actor and the trigger on every line, work over many items) stays `not-yet`, said so.
- *Catch up:* take the module, `harness/checks/log-events.mjs` with its page and tests, `harness/log-events/generate.mjs`, the `package.json` script and the line in `AGENTS.md`; change each of your own `tracing::...!` calls to `log_event!` (the check names them) and run the generator.

## 0.19.0

The first UX decisions, enforced: a short list of choices about what a person sees and does that more than one page will face, answered once, with a check, typed components and a review lens that keep every page to it.

- **The list** (`resources/js/stock-components/ux-decisions/uxDecisions.ts`) is **a starting list that a project is meant to change**: where a form opens (a dialog up to 3 fields, a page beyond), how a list is shown (a table in a panel when it can grow, a card when it stays small), the actions of a row (one button, or an "Actions" menu when rows can have more than one), what an empty list says (also when nothing can be made from here: `empty-display.nothing-to-make`, a situation added to the starting list because the activity, Settings and phone lists fit none of the others), what is asked before something goes (nothing when it can be undone, a dialog titled with the thing, the consequences listed and the name typed when more goes with it), how an outcome is shown (a toast when it worked, a message at the field when it did not), what is left out or greyed, where a page's actions sit, tabs for a thing with much to show, which column headings sort, and one word for making something new (**Create**; **Add** for putting something that exists into something else). Each question says what it covers and what it does not; each situation has an answer for each screen (wide, phone), and a missing answer does not compile. A key is `<question>.<situation>`, never renamed or reused: a key no longer needed goes into `retiredKeys`. Change an answer there and nowhere else.
- **The check `ux-decisions` (R40)** fails a question without a description, a situation without an answer for a screen, a key lost without being retired, a page or dialog without a `UX decisions: <keys>` line in a comment beside its purpose (or `UX decisions: none needed`), and a key that is not on the list; with tests that catch and that do not catch. The pages that do not say it yet are on `harness/ux-decisions/old-files.json`, a list that only gets shorter. `npm run ux-decisions -- <key>` prints everything that rests on a key; `npm run ux-decisions:keys` records a new key.
- **Typed components:** `TablePanel`, `ActionMenu`, `EmptyState` and `ConfirmDialog` take a required `uxDecision` that accepts only the situations they are the answer to (`collection-display.can-grow`, `row-actions-display.several`, the four of `empty-display`, the two confirmations). New: **`Toast`** and **`ToastRegion`** (`action-feedback.worked`; the region is a stock overlay fixed to the window's lower corner), **`SmallListCard`** (`collection-display.stays-small`) and **`FormDialog`** (`form-placement.small`: a card on a wide screen, the whole screen on a phone, with a Cancel), used by the cars. They name their decision in `data-ux-decision`.
- **The toast replaces the "Saved." banner** in the signed-in layout: what the app says in a flash message after something worked is a toast in the corner for a few seconds. `useToasts().show(message)` makes one.
- **"Create"** is the one word for making something new: the cars' button, title and finishing button, and the service accounts' button and token.
- **A page header keeps its action at the top right on a phone too (`page-actions-placement.main`). A new review lens, `ux-decisions`,** reads the list and answers, for each key a changed page names, whether the page does what the answer says, and whether it made a choice that belongs on the list.
- **A few real pages follow the list** and name their keys: the cars list (rows with the search above on a phone, a table on a wide screen), a car, the phone's cars list and personal settings, with before and after pictures in `docs/ux/`. Making a car (3 fields, which the list puts in a dialog) is a `FormDialog` opened by the button on the cars list, and changing one is the same dialog opened by Edit on the car's page; the old form pages stay reachable by address, on the old list, and go in a following change.
- *Catch up:* take the `ux-decisions` folder, the check with `harness/lib/ux-decisions.mjs` and `harness/ux-decisions/`, the lens and its line in `REVIEW.md`, the typed prop of the four components and the new ones; put your own pages on `old-files.json` the first time the check names them, and bring them to the list one by one. Adopting the design-principles release that has the Decide Once principle is a separate change.

## 0.18.0

Every page opens with its purpose, and a check keeps it so (the page-purpose principle of design-principles 7.17).

- **Each page (`*PurePage.vue`) opens with a comment** that says what the page is (`Purpose:`), who comes (`Who:`), the one job (`Job:`), the reasons they have for coming, in order (`Reasons, in order:`), and, where a reader would expect something that is not there, `Not here:`; a page that opens a modal also says what the modal is for (`Modal:`). Written for every page of the template, the cars' four included.
- **The check `page-purpose` (R37)** fails a page without that comment, or whose comment lacks a line; its page is `harness/docs/checks/page-purpose.md`, and its tests include a failing fixture. The coverage of the rules `page-purpose.exists` and `page-purpose.complete` is `checked`; `one-job` and `prominence-follows-priority` stay with the review (the UX lens, a later piece).
- *Catch up:* take `harness/checks/page-purpose.mjs` with its entries in `index.mjs`, `why.json`, `docs/checks.md` and the tests; write the comment on each page of yours (a page you wrote is yours to describe: the check names what is missing).

## 0.17.0

design-principles 7.5.0 to 7.17.1, with the families `code`, `ux` and `shared` (the coverage is written for the template).

- **`@rasmusgodske/design-principles` 7.17.1.** `npx design-principles whatsnew` shows eight new principles (page purpose, group by meaning, every state is designed, every action answers, mistakes are hard to make, same thing same way, logs answer questions, safe maintenance mode), new rules in data minimization, explicit events, nothing fails silently and testing, and every principle moved into its family folder.
- **`design-principle-coverage/sources.json` names the families adopted:** `code`, `ux` and `shared`. `operations` is not: the package describes it as how an application is run (hosting, recovery, access, isolation) and asks it of a project by name only; where an instance is hosted and backed up is the business of the repository that deploys it. `docs/design-principles.md` says so.
- **A coverage file for every new rule, written for the template and honest:** the UX, logs and page-purpose rules are `not-yet`, with the reason, until the pages are held against them, the review has a UX lens and logs have their event check (later changes); the bug-fix rule is `review` under the tests lens; the safe-maintenance-mode rules say rule by rule what the framework gives and what is missing (nothing is built). The files of the other rules moved to the installed version with `coverage bump`.
- *Catch up:* `npm install -D @rasmusgodske/design-principles@7.17.1`, take `design-principle-coverage/` and `docs/design-principles.md` (the coverage files are the template's; a project reads each one again against its own code), run `npx design-principles coverage --strict`.
## 0.16.0

There is no separate administration area: its pages are in the app, under Settings, in the ordinary frame: a separate area with its own sidebar was an odd second place to look, and its folded sidebar showed cut-off words and no icons.

- **The pages move:** Users, a person's Activity and Two-factor, inviting a user, Service accounts and making one are at `/app/settings/users[...]` and `/app/settings/service-accounts[...]`, with a trail that starts at Settings (a person has no page of their own, so Activity and Two-factor hang under Users). They are reached from their cards on the Settings page.
- **`/adm/...` answers with a redirect** to the new address, for every page it had, so a bookmark still works. A service that was never published can delete `src/routes/web/adm`.
- **Access is each page's own:** the `require_admin` middleware and the admin web shell are deleted; each page's on-behalf and authorization service decides (an ordinary user gets 403 on the list; the invite and make-service-account forms say why they cannot). The route tree's rule that a stack is set once, at the prefix, stays.
- **Deleted:** the `web_shell/admin` module (layout, navigation, translations, tests) and the test about the admin area. The `breadcrumb` services of `identity/user` and `settings` give the trail's first steps, so no page writes an address of another module.
- **The sidebar's entries have icons** (`NavItem`, the icon chosen by the last word of the address in `AppLayout`), so the folded strip of icons says what each entry is.
- *Catch up:* take `src/routes/web/**`, the data views of `identity/**` that build the trails, the new breadcrumb services, `docs/paths.md`, `docs/modules.md` and the browser page objects of the moved pages; delete `web_shell/admin`. A link of yours to `/adm/...` keeps working through the redirects; point it at the new address.

## 0.15.1

A page that holds a `DataTable` no longer asks the browser to evaluate a string, which its policy forbids. Found in a service built on the template, where the console reported "the page's settings blocked a JavaScript eval (script-src)" on every list page.

- **`vite.config.ts`** answers the one library that did it: `vuedraggable` (under the stock `Sortable`, which a `DataTable` brings in) found the global object with `new Function('return this')()`, caught the refusal, and left a violation in the browser's report. A small plugin tells code in `node_modules` that the global object is `globalThis`. **The policy is not loosened**: `unsafe-eval` is added nowhere.
- A browser test opens the cars list and fails on any `securitypolicyviolation`. Checked both ways: it fails without the plugin and passes with it.
- *Catch up:* add the `withoutEval` plugin to `vite.config.ts`. If a library of yours needs eval in earnest, the answer is another library, not the policy.

## 0.15.0

Settings: a page of cards for the whole service, for administrators whose only responsibility is to link to the settings pages of other modules: each page belongs to its own module, and the settings module reaches out to the others, not the other way.

- **A `settings` module** that owns nothing but the page (`/app/settings`): a grid of the stock `LinkCard` (an icon in a round tile, a name, one line) on the stock `IndexFrame`. It knows no setting. A module that has settings registers a `SettingsCardHook` where it lives (`inventory`, as the template does for who may see entries about a subject) and the page asks for the cards in order. **A module that is deleted takes its card with it**; deleting the settings module leaves every other page working.
- **Cards on day one:** Users and Service accounts, handed over by `identity/user` and `identity/service_account`. A project's own modules add theirs the same way (the authentication settings of a later version do).
- **Who may open it** is a registered answer too (`SettingsAccessHook`): the user module says "whoever manages the users", so the settings module knows no roles, and the entry in the navigation asks the same question as the page.
- **The navigation has a Settings entry for administrators;** the account menu loses its Administration entry (the account menu is for you: personal settings, your security, your session).
- *Catch up:* take `src/modules/settings/**`, its pure and connected pages, the two card registrations (`user_settings_card_service.rs`, `service_account_settings_card_service.rs`), the navigation entry in `web_shell/app` and its `settings_card` count, the route, and the change of `UserAccountMenu`. A service that has no administration deletes the module and the two registrations.

## 0.14.0

The template's own administration pages are on the list frame, which were plain lists with a form left open and five buttons on every row.

- **Users** (`/adm/users`): a table (name, email, role, status as a mark with a word), search, a role filter and a status filter with "Clear all", sorting, the count at the foot, a click on a row opens the person's activity, and what were five buttons on every row is **one menu** (Activity, Two-factor, Make or Remove admin, Enable or Disable, Erase). Inviting a user is **a page of its own** (`/adm/users/create`), not a form left open on the list.
- **Service accounts:** the same shape; making one is a page of its own (`/adm/service-accounts/create`; the handler that saves is now `store`, as in the other modules); a token's secret is shown once above the table.
- **A person's activity** is a table too (what happened, the event, about, done by, when), with search and the count.
- No back button and no Cancel on these pages: the trail is the way back. The administration layout takes `titleInBar` like the app's.
- *Catch up:* take the three connected and pure pages of `identity/user`, the two of `identity/service_account`, the new data views and view structs and the `create`/`store` handlers with their routes (`src/routes/web/adm`), the translations, and `harness/dev/screenshot-pages.mjs`. The handler of a service account's form is renamed (`create` shows the page, `store` saves): a project that links to it by name follows the generated actions.

## 0.13.0

A list page has the shape that people expect of an index page: an icon, a description of what it is, the action at the top right, a table with filters and a designed empty state; the template's own list page is the model.

- **Stock pattern `IndexFrame`** (`stock-components/patterns/IndexFrame`): an icon tile, the page's name (the page's one `h1`), a line that says what the page is, the page's action at the top right, and a body. It is the frame and nothing more: the body is whatever the page puts there, usually the stock `TablePanel` (search and filters, the table, the count at the foot) or an `EmptyState`, equally a grid of cards. With `AppShell`'s new `titleInBar` set to false the name reads once and the top bar holds only the toggle (and a trail when there is one).
- **The cars list is built on it:** a table (name, make, model year) with search, sorting, a menu at the end of each row, the count at the foot, an empty state with the same action, and a second one when the search finds nothing. A click on a row opens the car. Making a car is its own page, as before; there is no Cancel and no back button.
- **`TablePanelFooter`** takes `count` and `countLabel` (a plain "6 cars"); **`Badge`** takes `dot` and `pulse` (a status that is a mark with a word); **the options of a filter open over the page,** not inside the bar (the filter bar grew by 40 pixels with each open filter, the options beside the trigger).
- *Catch up:* take `IndexFrame`, the three small changes to `TablePanelFooter`, `Badge` and `Popover`, `AppShell`'s `titleInBar`, `AppLayout`'s `titleInBar`, and rebuild each list page of yours on the frame the way `CarIndexPurePage` is; its connected page passes `titleInBar: false` and no breadcrumbs.

## 0.12.0

The account at the foot of the sidebar is one button that opens a menu: a more modern shape, where actions a person does not need now are not on show.

- **Stock pattern `AccountMenu`** (`stock-components/patterns/AccountMenu`): an avatar, a name, a second line, a small chevron, and a menu that opens from it (the stock `DropdownMenu`). In the strip of icons the avatar alone, the menu opening beside it. It knows nothing of users or sign-in: it is handed its entries in groups (a text, an icon of the stock set's library, an id) and says which was chosen. **A project adds to it** through two slots, `extra` (groups, entries or content of its own, as menu parts) and `footer` (a version line, say); the template shows no version line itself.
- **`UserAccountMenu`** in `identity/user`'s domain components: Personal settings, Security, Administration (only for a person who may open it), Sign out; the email alone at the top. Its connected twin takes the person to the page a choice names. The stock `AppShell` holds no account: it has its slot at the foot of the sidebar, which `AppLayout` and `AdminLayout` fill. The old foot (name, loose links, a Sign out button) and its texts are gone.
- **The administration area's way back to the app** is an entry of the same menu ("Back to the app"), not a second link.
- **The avatar is centred in the strip** (the foot's margin is dropped when the sidebar is folded).
- *Catch up:* take the three component folders, `AppShell.vue`'s one class, the two layouts' foot, the translations of `identity/user`, `web_shell` and the stock set, and the page object of the layout in the browser tests. A project that wrote its own foot keeps it.

## 0.11.3

The app speaks `APP_LANGUAGE` (English) to everyone, whatever the browser asks. A first user got a Danish page he did not want. A person's own setting still wins, and a project that wants the browser followed turns one setting on.

- **`APP_LANGUAGE_FROM_BROWSER`** (default `false`, in `secrets.json`): the browser's `Accept-Language` is read only when it is on. Tests for both; the browser spec expects English from a Danish browser.
- *Catch up:* take `translation_config.rs`, `translation_language_header.rs`, the tests and the setting's entry in `secrets.json`. A project that depends on the old behaviour sets `APP_LANGUAGE_FROM_BROWSER=true`.

## 0.11.2

Browser tests no longer fill the dev instance, `qa` runs them, and `storage/` is ignored as a whole. Found in a service built on the template.

- **`npm run test:browser`** (`harness/dev/browser-tests.sh`) starts a server, a queue worker and a database (`app_browser`) of its own, on port 8001, runs Playwright against them and removes the database after. It starts Postgres if it is not running. What a test makes (users, rows) is never in the instance you look at.
- **`npm run qa` runs them** (not in `qa -- fast`, and not in CI, which has its job for the built image), so a green `qa` on a machine is a green CI.
- **`.gitignore` ignores everything under `storage/`** but the placeholder of `storage/app/`: build output, a repository a test cloned and pictures were taken into a commit by `git add -A` twice. `start_postgres` moved into `harness/dev/lib.sh` so both scripts share it.
- *Catch up:* take `harness/dev/browser-tests.sh`, `start_postgres` in `lib.sh` and its use in `start.sh`, the `test:browser` script and the `qa.sh` step, and the `storage/` rule of `.gitignore` (check `git status` for a folder under `storage/` you meant to keep).

## 0.11.1

The dev instance opens from a machine that is not the one it runs on, runs what a queued or scheduled job needs, and starts from a fresh clone without a stumble. All of it found in a service built on the template.

- **`npm run dev:built` and `TRUSTED_PROXIES`:** the dev mode loads its scripts from `localhost:5173`, so behind a workspace address (a proxy that ends https) the page was blank. `dev:built` serves the built frontend in place of Vite (`DEV_BUILT=1 npm run dev:start` starts that way); `TRUSTED_PROXIES` (`*` or networks, default none) says whose `X-Forwarded-*` headers the app believes. Registered in `.env.example` and `secrets.json`; tested both ways.
- **`dev:start` starts a queue worker and a scheduler,** as it said it did, and the image's entrypoint runs both beside the server, each started again if it stops. `dev:status` and `dev:stop` know them.
- **`dev:start` checks the key on every run,** not only when `.env` is made, and stops with a message when `key:generate` fails (a first run that failed half way used to leave an `.env` with no key and one line scrolled past).
- **The dev container:** `"init": true` (process 1 collects ended children), and the two named volumes (cargo's registry, sccache) are made writable by the user when the container is created.
- **`.config/nextest.toml` runs a failed test again, up to twice.** About one full run in three failed one unrelated test with "database is locked" (the framework's boot, laravel-rust 0.3.0, writes under another test's read snapshot; no busy timeout waits that out). nextest names a retried test FLAKY in its summary, so it stays visible; remove the file when the framework is fixed.
- **The AI review follows a branch from round to round.** `review.yml` checks out the pull request's own head commit, not the merge commit GitHub makes for the run. A round remembers the commit it reviewed; a merge commit exists only in its own run, so the next round could not find it and every push started again at round 1 (in the first service built on the template one pull request took 22 runs of the review because of it). *Catch up:* add `ref: ${{ github.event.pull_request.head.sha }}` to the checkout step of `.github/workflows/review.yml`.
- **`docs/dev-environment.md` and the README** say how to start the dev container without VS Code, and how a port is reached from a machine that is not a laptop.
- *Catch up:* take `harness/dev/{built,start,status,stop,lib}.sh`, `harness/docker/entrypoint.sh`, the `dev:built` script, `src/config/proxies.rs` with its two lines in `src/config/mod.rs` and `src/routes/mod.rs`, `TRUSTED_PROXIES` in `.env.example` and `secrets.json`, the devcontainer's `init` and `postCreateCommand`, `.config/nextest.toml`, and the test `secure_defaults/trusted_proxies.rs`. If your `start.sh` starts other processes, keep them.

## 0.11.0

Backups and restore. The template runs no backups and names no provider; it states what a project's database must offer and watches that it keeps doing so.

- **`docs/deploy.md`, "Backups and restore":** the database restores to any minute, backups live somewhere other than the database, their lifetime is `BACKUP_RETENTION_DAYS` and matches the personal data register, a restore is tried on a schedule, and what to run after a restore (`users:reapply-erasures`, `protected-data:status`, `auth:retention`). Why the list of erased people is a file (`ERASED_USER_IDS_FILE`): a table would be rolled back with the restore; the deployment must mount it outside the container's disk and the database's volume.
- **`backups:check`** (new module `support/runtime/backup_monitor`, every five minutes): reads the newest restore point from `pg_stat_archiver` and fails loudly, through the error tracker, when it is older than `BACKUP_MAX_AGE_MINUTES` (60), missing, or unknowable with nobody deciding who watches it. A provider that hides the age: set `BACKUP_MONITORED_BY_PROVIDER=true` and use the provider's own alert. SQLite: nothing to check. It is a watched job (`backups-check`).
- **`restore-drills.json` and the check `restore-drills`:** how often a restore is tried and when it last was; once `in_use` is true the build fails when the last drill is older than `interval_days` (90).
- *Catch up:* take the module, the schedule line, `restore-drills.json` and its check; set `BACKUP_RETENTION_DAYS`, `BACKUP_MAX_AGE_MINUTES` and, if needed, `BACKUP_MONITORED_BY_PROVIDER`; set `in_use` when the app runs for real people; mount `ERASED_USER_IDS_FILE` on storage of its own.

## 0.10.0

Translations: the app's own text in several languages, with layout that follows the reading direction.

- **Fluent files in each module.** `src/modules/<path>/translations/<language>.ftl` (English is the source, Danish ships) hold every
  button, heading, label, flash message, refusal message and email of the module; the stock components keep theirs in
  `resources/js/stock-components/translations/`. Keys start with the owner's path (`car-index-new-car`, `stock-pagination-next`).
  `docs/translations.md` has the rules, how to add a key and how to add a language in one run.
- **One source.** The backend compiles the files in (`build.rs`, the new `support/runtime/translation` module: `TranslationQueryService`,
  language chosen from a person's setting, then `Accept-Language`, then `APP_LANGUAGE`; `Content-Language` on the response; plurals
  per language). `npm run types:generate` copies them to each module's frontend `generated/translations.ts` with the keys as a type,
  and `types:verify` fails when the copy is stale. `@fluent/bundle` is the browser half.
- **The environment speaks and reads.** `ComponentEnvironment` gained `direction` and `translate`; `ComponentEnvironmentRoot` takes the
  `translate` prop, and sets `lang` and `dir` on its own container. The shared Inertia prop `locale` carries the server's choice. Pages
  take `const t = useTranslate(() => props.componentEnvironment)` from their module's generated file; a stock component that is not
  given an environment uses `useInjectedTranslate()`.
- **Checks.** ESLint `template/no-plain-text` (no text in a template outside `t(...)`), `template/no-physical-direction` (`ms-`, `me-`,
  `start-`, `end-`, `text-start`, `rounded-s`, `border-e`, never left and right; zero exceptions but centring and edge-named
  sides), and the structural check `translations` (R35): every language complete with the same variables, keys owned and unique,
  every key used exists, no dead key. `module-shape` allows a `translations/` folder.
- Directional icons turn over for right-to-left through one class (`directionalIcon`). Numbers, charts and phone numbers do not.

*Catch up:* copy `docs/translations.md`, `harness/translations/`, `harness/lib/translations.mjs`, the two ESLint rules and
`harness/checks/translations.mjs`, `src/modules/support/modules/runtime/modules/translation/` and the `build.rs` part that embeds the
files, `resources/js/stock-components/lib/{translate,directionalIcon}.ts` and the stock `translations/`, then write `en.ftl` and
`da.ftl` for each of your modules (the `no-plain-text` lint lists every text still to move) and run `npm run qa`. A page of yours that
used `ml-`, `pr-`, `left-` or `text-left` changes to the logical class (the lint names each).

## 0.9.3

- **`key:generate` runs before there is a key.** Since 0.9.0 the app refuses to start without `APP_KEY`, which also stopped the command that makes one (`dev:start` could not create a first `.env`). The start check now steps aside for that one command. *Catch up:* in `ProtectedKeyProviderService::boot`, return early when the command is `key:generate`.

## 0.9.2

- **A skip is judged without a new push.** Re-running the review job on the same commit, after the author wrote `skip <id>: <reason>`, is now the next round (before, it returned the old answer). **How to catch up:** copy `harness/review/plan.mjs`, `run.mjs`, the test, and the sentence in `REVIEW.md`. Nothing in the application changes.

## 0.9.1

- **The AI review converges.** Findings now carry a level (blocker, should-fix, nice-to-have) and one sentence on what happens if the change ships. Only an open blocker or should-fix blocks. A later round sees the last review (state in the workflow's own comment) and checks only the earlier findings and new blockers on lines the push added; a push names what it fixes (`fixes <id>` in a commit message), and code beyond that gets a full review with the round count restarted. A should-fix can be skipped with a comment `skip <id>: <reason>`. After round 3 the should-fixes left become follow-ups in one issue per pull request, and a final blockers-only pass over the whole change runs once a round is clean. `REVIEW.md` has the rules.
  **How to catch up:** copy `.github/workflows/review.yml` (it also needs `issues: write`), `harness/review/` (`rounds.mjs`, `from-comments.mjs`, `follow-ups.mjs`, and the changed `plan.mjs`, `fan-in.mjs`, `run.mjs`, tests and fixture), `REVIEW.md` and `review/README.md`. Nothing in the application changes.

## 0.9.0

Design principles 7.5.0 (`@rasmusgodske/design-principles`): four new principles, followed as far as the template can alone. Each rule has a coverage file; what needs a person or a real deployment says `not-yet` and what would close it.

- **Secrets on a list.** `secrets.json` lists every secret and setup value the pipelines and configuration ask for, with no values (what for, where it lives, used by, secret, rotate). The checks `secrets-list` and `secret-scanner` keep it true both ways and keep gitleaks scanning every change; the log check also refuses a field named like a key or credential. *Catch up:* copy `secrets.json`, `docs/secrets.md` and the two checks, and write an entry for each of your own secrets.
- **Nothing fails silently.** New module `support/runtime/error_tracking`: every failure is reported to an error tracker (`SENTRY_DSN`, off until set) with the version, the actor id and where it was raised, and no personal data; `known-errors.json` leaves an error alone until a date, then it alerts again (check `known-errors`). `scheduled-jobs.json` decides every scheduled job as watched or not worth watching (check `scheduled-jobs`); the watched retention job checks in with `MONITOR_CHECK_IN_URL` after each run. `.github/workflows/uptime.yml` asks `PRODUCTION_URL/health` every five minutes. `docs/errors.md` is the errors page. *Catch up:* take the module, the two lists, the two checks, `harness/ci/uptime.sh` and the workflow; register the reporter with `.with_errors` in `src/app.rs`; fill in the tracker, the alert channel and the monitor on `docs/errors.md`.
- **Personal data has a purpose.** `personal-data-register.json` (every place and every database column, sorted personal / may contain / not personal and sensitive or not), `docs/personal-data.md`, a deletion plan and an export plan, and a Rust test that fails on an unsorted column. Checks `personal-data-register` and `protected-data`. `auth:retention` now also deletes old records after `AUTH_RECORD_DAYS` (365), and erasing a person records their id in `ERASED_USER_IDS_FILE` for `users:reapply-erasures` after a restore. *Catch up:* write the register for your own columns (the test names each one), and set `ERASED_USER_IDS_FILE` outside the database's backups.
- **Protected sensitive data.** The authenticator secret is `Encrypted<String>`; passkey challenges are stored as a hash; new module `support/runtime/protected_data` (migration `2026_12_16_000001_create_protected_data_rotations_table.rs`) with a scheduled re-encryption job (resumable, daily, no actor) and the commands `protected-data:reencrypt <administrator email>` and `protected-data:status <administrator email>` (fails while a value uses a previous key); like `auth:retention <administrator email>` and `users:reapply-erasures <administrator email>` they run as a named administrator through an on-behalf service (`UserAdministratorResolutionService` builds the actor); the app refuses to start without a usable key. `docs/protected-data.md` has the litmus test and the rotation steps. *Catch up:* register each encrypted column with `inventory::submit! { ProtectedColumn {..} }`.
- **Not yet, honestly:** backups (none in the template: lifetime, never-edited, retired keys kept), the key's second way in, a real tracker project and alert routing, the outside check with a provider separate from GitHub, the monitor that alerts on a missing check-in.
## 0.8.0

Sign-in steps and factors: a leaked password alone can be made never enough.

- **The door returns where the person goes next.** A sign-in method proves who someone is, then calls `SignInDoorService::complete`,
  which now starts a *sign-in attempt* and runs the registered steps; it returns `SignInNext` (`Refused`, `SignedIn`, or
  `StepRequired { path }`) instead of a `bool`. Only when every step that applies is done does the attempt become a session.
  `SignInDoorService::complete_with_two_factors` is for a method that proved two at once (a passkey; OIDC passes it because the
  provider brings its own). `user_sessions` gained `proven` and `factors_proven`.
- **Steps.** `SignInStepRegistration` (`inventory::submit!`) adds a step from any module; the template ships one, `second_factor`
  (`sign_in_step/second_factor`, page `/auth/second-factor`).
- **Factors** (`identity/authentication/factor`): passkey, authenticator code (TOTP, secret stored encrypted), email code and email
  link (the magic link now lives here once; `sign_in_method/magic_link` is thin), each with its own table; one shared `factors`
  row per factor set up, `factor_uses` for every use and failed attempt (what step-up and lock-out ask), `factor_changes` for what
  happened to the set. Retired, never deleted. No recovery codes.
- **Step-up.** A sensitive action asks `FactorStepUpQueryOnBehalfService::check(session, StepUpAction)`; the answer is an action check
  that refuses with "Verify it's you first." until the person verified within the minutes the project sets.
- **Project rules in one place:** `config/sign_in_rules.rs` and the settings `AUTH_SECOND_FACTOR` (`off` default, `admins`, `everyone`),
  `AUTH_SESSION_DAYS` (30) and `AUTH_STEP_UP_MINUTES` (10). `passkey` joins `AUTH_METHODS` (off by default).
- **Admin reset per factor** (`/adm/users/{id}/factors`), emailing the person, ending their sessions; `factors:reset <email>` on the
  server for the last admin. The **"Sign-in and security"** page (`/app/settings/security`) lists ways to sign in, factors by kind,
  sessions and recent security activity.
- Recipe `mobile-app` 1.0.1 follows the new door.

*Catch up:* take the new migration `2026_12_15_000001_create_sign_in_attempt_and_factor_tables.rs`, the `authentication` module (and
its new `factor` and `sign_in_step` children), the routes (`routes/web/auth/second_factor.rs`, `routes/web/app/factors.rs`, the two
lines in `routes/web/adm/users.rs`), `p256`, `ciborium`, `qrcode`, `hmac` and `sha1` in `Cargo.toml` and `dependencies.json`, and
the pages under `resources/js/.../authentication/`. A sign-in method of your own must handle `SignInNext` (see `password`'s
`sign_in.rs`): redirect to `next.destination()`. Then set `AUTH_SECOND_FACTOR=admins` in production and run `npm run qa`.

## 0.7.0

- **Recipe `mobile-app` 1.0.0:** store apps (a Capacitor shell that loads the live site) with push, biometric sign-in, app links, CI to TestFlight and
  Google Play's testing track, and the secrets in Bitwarden. Nothing changes in the base. See `recipes/mobile-app/CHANGELOG.md`.

## 0.6.0

The template moved to `RasmusGodske/laravel-rust-template` (`template-origin.json` now names it), and the stock components became part of it.

- **Stock components live in the template.** `resources/js/stock-components/` now holds the components with their tests, harnesses,
  sample data, docs (`docs/component-packages.md`, `docs/tokens.md`) and their own ESLint rules (`lint/`): pure (no session, router,
  server or app code), importing only their own folder and the UI library, sized by the parent's width and never the screen's. The
  separate registry and its `stock:install` tool are gone; a change to a component is an entry in this changelog.
  *Catch up:* copy `resources/js/stock-components/` from the template (your own edits to a component are yours to keep: compare
  before you overwrite), take the setup in `resources/js/domain-components/modules/support/modules/testing/vitest.setup.ts`, drop the
  `registries` entry of `components.json`, the `stock:install` script and `harness/stock/`, and run `npm run qa`.

## 0.5.0

The first versioned release. Everything below existed before it; a project made from the template at this version needs nothing.
A project that began earlier and wants these in: take what you want from the list, each point says where to look.

- **Design principles adopted** (`@rasmusgodske/design-principles` 7.2.0, now 7.5.0): `design-principle-coverage/` says how each rule stands,
  `npm run qa` checks it with `--strict`, `docs/design-principles.md` explains. *Catch up:* add the package, run
  `npx design-principles coverage init`, and write each file honestly.
- **Watched dependencies:** everything pinned (images and workflow steps by digest, npm packages exactly), `renovate.json`
  (grouped, 14-day wait except security fixes, patch and minor merge when green, majors wait for a person), `osv-scanner` and
  `cargo-deny` in CI and on a daily schedule (`.github/workflows/scheduled-scan.yml`), exceptions only with a reason and an end date
  (`osv-scanner.toml`), a record per direct dependency (`dependencies.json`), and the checks `pinned-dependencies`, `dependency-records`
  and `dependency-exceptions`. *Catch up:* copy those files, then write a record for each of your own dependencies.
- **Versioning:** a release workflow tags `YYYY.MM.DD.N`, the version is compiled into the binary (`build.rs`, `APP_VERSION`), there is a
  version endpoint, the version is on every response and log line, and `harness/release/version.mjs` derives the store build number.
  See `docs/versioning.md`. *Catch up:* add the `support/runtime/app_version` module, `build.rs`, the Dockerfile arguments, the route in
  `src/routes/api/version.rs`, the middleware in `src/routes/mod.rs` and the release workflow.
- **Recipes:** optional extras live in `recipes/`, and the skill `template-recipes` lists them, applies one or more, and catches a project up
  to a newer template version. First recipe: `activity-export` 1.0.0. *Catch up:* copy `recipes/`, `.agents/skills/template-recipes/`, `justfile`
  and `template-origin.json` (set `template.version` to the version you are on).
- The dev seed with believable data and `npm run screenshots` for every page; a check that tests build other modules' data through services.
