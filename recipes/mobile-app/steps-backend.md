---
description: The backend and web-page side of the mobile app recipe, as steps for the recipe's steps.md - what to copy, which existing files to edit and how, what to generate and run, and what could not be proven here.
---

# Steps: the server and the web pages

The server and web-page half of [steps.md](steps.md), step 5. `reference/` holds the new files whole at their
template paths, `tests/` the new Rust and browser tests at their paths under `tests/`, and `reference/modified-files.patch` the edits to
existing files, as one patch made against template 0.7.0 (it applies to 0.6.0 and later).

The module READMEs that travel with the new code, so the docs check can reach them from here:
[device key](reference/src/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/README.md),
[push notification](reference/src/modules/push_notification/README.md).

## What it adds

| Piece | Where | What it does |
| --- | --- | --- |
| Device key sign-in method | `src/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/` | A phone gets a key after a normal sign-in, keeps it behind Face ID or a fingerprint, and a glance signs it back in when the session has run out. The key is replaced on every use; a replaced key used again signs the phone out for good. The same row holds the phone's push token. A person sees and signs out their phones on `/app/settings/phones`. |
| Push notification | `src/modules/push_notification/` | `PushSendOnBehalfService::send_to_user`: Firebase (HTTP v1), a fake, or disabled and saying so. |
| App links and shell detection | `src/modules/web_shell/modules/mobile/` | `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`, from config, 404 until set; the `AppShell/<version> (<platform>[; staging])` User-Agent token parsed into `shell.app_shell` on every phone page. |
| The page's bridge, offline handling, biometric button, push registration | `resources/js/connected-components/modules/web_shell/modules/mobile/components/` and the sign-in page | `appShell.ts` (the plugin's surface and a fake), `useOnline.ts`, `useShellSetup.ts`, `MobileLayout.vue`, `deviceKey.ts`, `MobileSignIn.vue`. |

### Why a new sign-in method and not the API token module

An API token acts as the user and never starts a session; a device key must start a session through the one door
(`SignInDoorService`), is rotated on every use, belongs to one phone (label, platform, push token, last use) and is shown on the
person's phones page. Those are the shape of a sign-in method (its own table pointing at the user, ending at the door), so it sits in the
`sign_in_method` family beside password, magic link and OIDC. Erasing a user forgets their phones with the other methods
(`SignInMethodDeletionService`); a disabled user is refused by the door.

## The bridge to the native shell (the contract the page codes against)

Capacitor plugin `AppShell`, every method promise-based:

- `getInfo() -> {version, platform: 'android'|'ios', biometricAvailable, pushConfigured}`
- `saveSignInKey({key}) -> {}`: stores in Keystore/Keychain, readable only after biometrics
- `readSignInKey() -> {key: string|null}`: prompts Face ID or a fingerprint; null when there is no key or the person cancelled
- `clearSignInKey() -> {}`
- `requestPushPermission() -> {granted}` and `getPushToken() -> {token: string|null}`
- events `pushOpened {url}` (a tapped push) and `pushReceived {title, body, url, data}` (arrived while the app is open)

The User-Agent the shell adds to every request: `AppShell/<version> (<platform>)`, or `(<platform>; staging)` for the second app.
The page only ever opens a push's `url` when it is a path on its own site (`ownPath`).

## Steps

1. **Check it fits.** The project has `identity/authentication/sign_in_method` with the `oidc` and `magic_link` modules,
   `web_shell/modules/mobile` with `in_mobile_shell`, the mobile sign-in page and `resources/js/connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue`.
   If one is gone, stop and say which.
2. **Copy the new files.** From `recipes/mobile-app/reference/`: only the folders `src/`, `resources/` and `database/`, to the same places in the
   project root (the shell and the workflows are step 3 and 4 of `steps.md`; `modified-files.patch` is step 3 here). From `recipes/mobile-app/tests/`: only
   `modules/` and `browser/` (if present), into the project's `tests/` (`tests/mobile/` belongs to the shell and goes to `mobile/tests/`).
   Rename the migration's date prefix if the project's newest migration is later than `2026_12_16_000100`.
3. **Edit the existing files**: `git apply --3way recipes/mobile-app/reference/modified-files.patch`. When it does not apply, make the same
   edits by hand; they are, in full:
   - `Cargo.toml`: `ring = "0.17.14"` under `[dependencies]` (it is already in the lock file through the TLS stack). `dependencies.json`: a
     record for `ring` ("signs, with RS256, the assertion that trades the Firebase service account for an access token to send pushes").
   - `src/modules/mod.rs`: `pub mod push_notification;`
   - The sign-in method kind is no longer an enum (template 0.25.0): the method uses `AuthenticationSignInMethodKind::named("device_key")`, and registers once with
     `SignInMethodRegistration::new("device_key", 50, SignInRegistrySwitch::Ticked, ..)` (its label and description in its own translations, `with_erase` for
     `DeviceKeyDeletionService::forget`). The hunk of `modified-files.patch` for the kind file does not apply: leave it out.
   - `.../authentication/config/authentication_config.rs`: the doc line of `methods` names `device_key`.
   - `.../sign_in_method/modules/mod.rs`: `pub mod device_key;`
   - `.../sign_in_method/services/sign_in_method_deletion_service.rs` needs no line since template 0.25.0: the registration's `with_erase` does it. The hunk does not apply: leave it out.
   - `.../sign_in_method/views/sign_in_method_mobile_sign_in_view_data.rs` and `data_views/sign_in_method_mobile_sign_in_data_view.rs`: a `device_key: bool`,
     true when `AUTH_METHODS` names `device_key`.
   - `.../sign_in_method/README.md`: the module in `depends_on` and a row in the table of methods.
   - `src/modules/web_shell/modules/mobile/`: `mod.rs` (the role folders `handlers` as `role_handlers` and `services`), `config/mod.rs`, `data/mod.rs`,
     `data/web_shell_mobile_layout.rs` (a field `app_shell: Option<WebShellMobileAppShell>`), `data_views/web_shell_mobile_layout_data_view.rs`
     (`app_shell: AppShellQueryService::current()`), `middleware/in_mobile_shell.rs` (`AppShellQueryService::tag(...)` with the User-Agent),
     `public/mod.rs`, `README.md` (the two `depends_on` entries and the section on the shell and the app links).
   - Routes: `src/routes/web/public.rs` (the two `/.well-known` routes, to `mobile::android_asset_links` and `mobile::apple_app_site_association`),
     `src/routes/web/mobile/auth/sign_in.rs` (`POST /sign-in/device-key` to `device_key::sign_in_with_key`),
     `src/routes/web/mobile/app/mod.rs` and the new `device_key.rs` (`POST /device-key` and `PUT /device-key/{id}/push`),
     `src/routes/web/app/mod.rs` and the new `phones.rs` (`GET /settings/phones`, `POST /settings/phones/{id}/revoke`).
   - Frontend: `MobileLayout.vue` (offline banner, sign-out disabled offline, the biometric offer, a push that arrives while open),
     `MobileSignIn.vue` and `MobileSignInPurePage.{vue,fixtures.ts,test.ts}` (the glance button, `offline`, `notice`).
   - `docs/modules.md` (the two modules in the tree and the table), `docs/paths.md` and `tests/modules/support/modules/runtime/modules/web_areas/route_tree.rs`
     (names under `/.well-known` are fixed by whoever reads them, so the spelling rule skips them), `harness/dev/screenshot-pages.mjs` (an entry for
     the `Phones` page).
   - Tests: `tests/modules/main.rs` (`mod push_notification;`), `tests/modules/identity/.../sign_in_method/modules/mod.rs` (`mod device_key;`) and
     the tests appended to `tests/modules/web_shell/modules/mobile/mod.rs`.
4. **Generate and format**: `cargo build` (writes `ring` into `Cargo.lock`), `cargo fmt`, `npm run types:generate`, `npx prettier --write resources harness tests`. Commit the generated TypeScript.
5. **Switch it on** in the environment of each deployment (none of it is needed to run the tests):
   - `AUTH_METHODS=password,magic_link,device_key`
   - app links: `APP_LINK_ANDROID_PACKAGE`, `APP_LINK_ANDROID_SHA256_FINGERPRINTS` (comma separated), `APPLE_TEAM_ID`, `APP_LINK_IOS_BUNDLE_ID`
   - push: `PUSH_DRIVER=fcm`, `FCM_PROJECT_ID`, and `FCM_SERVICE_ACCOUNT_JSON` or `FCM_SERVICE_ACCOUNT_FILE` (the Firebase service account with the role
     Firebase Cloud Messaging API Admin). Without them the sender is disabled, says so in the log and in its report, and sends nothing.
6. **Run**: `cargo test`, `cargo clippy --all-targets -- -D warnings`, `cargo clippy --no-default-features -- -D warnings`, `npx vitest run`,
   `npm run qa`. Every existing check and the new tests must pass.

## What was proven here, and what was not

Proven in the dev container: the Rust code compiles and passes clippy (default and release features); the integration tests (device key: issue,
sign back in, rotation, replay revokes the phone, revoked / expired / unknown / disabled-user keys refused, own phones only, the phones page, the
method switched off is a 404; push: fake, authorization, a path-only url, disabled, a Firebase account that cannot sign is a counted failure; app
links and shell detection) pass; the Vitest tests of the bridge, offline, setup, device key and pages pass; every structural check, generated types,
ESLint, Prettier, vue-tsc and the browser-test type check pass.

Not proven: a real call to Firebase (the token exchange and the send go through the framework's HTTP client but were never run against Google; the
RS256 signing of the assertion is untested for want of a key that may be committed), the Playwright smoke test of the phones page (written and type
checked, not run: it needs the running app and a browser), and the whole native half (biometric prompts, Keystore/Keychain, push delivery, the
stores' link verification), which belongs to the shell.

A replaced key used a second time signs the phone out for good, so a phone whose answer was lost on the way (it sent the key, the server replaced it,
the answer never arrived) must sign in the normal way again. That is the price of noticing a copied key.
