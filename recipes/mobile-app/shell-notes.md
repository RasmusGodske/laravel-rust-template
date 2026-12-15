---
description: "Background for the native shell step of the mobile app recipe: what the person edits, the commands and environment, the bridge contract, and what is not proven."
---

# The native shell: what to know

Everything below is proven unless it says "not proven". The shell is `reference/mobile/` (a whole project, 93 files before `npm ci`)
and its tests are `tests/mobile/` (31 node tests).

## What to copy where

1. Copy `reference/mobile/` to `mobile/` in the project (same folder name; the CI path filters and the tests assume it).
2. Copy `tests/mobile/*` to **`mobile/tests/`** (not `tests/mobile/`: the `tests-mirror-modules` check allows nothing but `tests/modules` and
   `tests/browser` under `tests/`). `npm test` in `mobile/` runs them; they need no device, and the Java one is skipped without a JDK.
3. Nothing else at the root. `mobile/.gitignore` covers what the shell generates and the secret files (`google-services.json`,
   `GoogleService-Info.plist`, `shell.generated.json`, `capacitor.config.json`, `www/offline.html`); `android/.gitignore` and `ios/.gitignore`
   come from Capacitor. The root ESLint, Prettier and tsconfig only look at `resources harness tests`, so they never see `mobile/`.
   I ran the template's non-Rust checks (component-boundaries, dependency-*, docs, pinned-dependencies, recipes, review-lenses,
   tests-mirror-modules, workflow-actions, ...) on a fresh copy with the shell applied: all pass. The Rust-based checks and gitleaks could not be
   run here.

## What the person edits: only `mobile/app.json`

`name`, `slug` (kebab-case, also the prefix of the Bitwarden secret names), `androidApplicationId`, `iosBundleId`, `scheme` (the sign-in
hand-back, `<scheme>://...`), `serverUrl` (https; the site the shell loads; its host is the app-link host), `environment` ("production"),
`linkPaths` (path prefixes that open the app: the default `/mobile/auth` and `/auth` are the template's sign-in routes, see below),
`push` (true once the App ID has the Push Notifications capability: it selects the iOS entitlement file with `aps-environment`).
Then run `npm run configure` (every npm script does it too). It rewrites two *committed* files, the app-link `<data>` lines in
`android/.../AndroidManifest.xml` (between the `app-links:paths` markers) and `ios/Variant.xcconfig`, so commit them; `node scripts/configure.mjs --check`
(and the test suite) fail when they are out of step.

The optional staging app is `app.staging.json` laid over `app.json` when `APP_VARIANT=staging` (own name, ids, scheme, server, environment; the
build refuses a staging app that shares its name, ids or scheme with the real one). Never required: delete the file if the project has no staging
app. Its User-Agent says `; staging`. CI should send it only to TestFlight and Play's testing track.

## Commands (what the workflows call; all run in `mobile/`)

| Command | What it does |
| --- | --- |
| `npm ci` | install the pinned Capacitor 8.6.3 (`--ignore-scripts` is fine) |
| `npm run configure` | app.json + env into the generated files and the two committed ones |
| `npm run sync` | configure, then `cap sync` (both platforms) |
| `npm run android:debug` | configure, sync android, `assembleDebug` -> `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run android:bundle` | configure, sync android, `bundleRelease` -> `.../bundle/release/app-release.aab`, signed |
| `npm run ios:configure` | configure, `cap sync ios` (the Xcode project reads `ios/Variant.xcconfig`; nothing else to write) |
| `node scripts/check-ios-variant.mjs <built Info.plist>` | macOS only: fails when the built app is not the app the run meant to build |
| `npm test` | the 31 tests |

Environment: `SHELL_VERSION` (calendar version `2026.12.14.2`), `SHELL_BUILD_NUMBER` (integer, as the workflows pass it; `BUILD_NUMBER` is an alias; derived from SHELL_VERSION by the same rule as
`node harness/release/version.mjs build-number` when unset, a test pins that they agree), `APP_VARIANT=staging`, `MOBILE_SERVER_URL`
(a debug build against the dev server: `http://localhost:<port>/mobile`, http only for localhost), and for a release build
`ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` (the CI job writes the keystore file from its
base64 secret and points the path at it). A release build without them stops before building with the one line
`Release signing credentials missing: set ... (CI fetches them from the secret store; ...)` (proven). `android/app/google-services.json` (written by CI from
the secret store, never committed) switches push on; without it the build compiles and `getInfo().pushConfigured` is false.

`scripts/gradle.mjs` needs `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) and a JDK 21 on the PATH or `JAVA_HOME`. These are the `tools` the recipe
must declare: **JDK 21 and the Android SDK (platform 36, build-tools 36.0.0, platform-tools) are not in the template's dev container**; it cannot
rebuild itself from inside, so it is a human step ("rebuild the dev container") or a user-space install. I installed both into `~/tools` for the proof
(Temurin 21 from adoptium, `commandlinetools` 11076708, `sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools"`, licences accepted).
On GitHub's `ubuntu-latest` runner JDK 17 and the SDK are preinstalled; use `actions/setup-java` for 21 (the Capacitor generated Gradle needs 21).
Node >= 22 (the Capacitor 8 CLI); Capacitor 9 needs Node 24, so the shell stays on 8.6.3 (the template's 14-day age gate refuses 8.7.1, which is younger).

## Dependencies and the template's dependency rules

- `mobile/package.json` pins all four dependencies exactly; `dependencies.json`, `dependency-records` and `pinned-dependencies` only read the
  **root** package.json, so they neither need nor accept records for it. Renovate (npm manager) finds `mobile/package.json` by itself. The Gradle
  and Android library versions are literal in `android/build.gradle`, `variables.gradle` and `app/build.gradle`, and Renovate's `enabledManagers`
  in `renovate.json` does not list `gradle` or `gradle-wrapper`: add them, or the Android libraries are never updated (I did not change renovate.json).
- `osv-scanner` in CI reads `mobile/package-lock.json` (a lock file); it does not read Gradle, so Android library advisories are not watched.
- The README of `ios/App/CapApp-SPM/` was deleted: the `docs` check wants front matter on every markdown file.

## The contract the web side builds on

`window.Capacitor.Plugins.AppShell`, the same on both phones, tests pin both sides: `getInfo()` -> `{version, platform, biometricAvailable, pushConfigured}`,
`saveSignInKey({key})`, `readSignInKey()` -> `{key}` (null when none or cancelled), `clearSignInKey()`, `requestPushPermission()` -> `{granted}`,
`getPushToken()` -> `{token}`, events `pushOpened {url}` and `pushReceived {title, body, url, data}`. `url` is always a **path (+query) on the server**,
or `""` in `pushReceived` when the push's url pointed elsewhere (Java and Swift both reject `//host`, `/\host`, other hosts, other ports, other schemes;
the Java side is compiled and run in the tests). Events are retained until the page adds a listener. `version` is the full `SHELL_VERSION` on both phones.
The User-Agent token is `AppShell/<version> (android|ios[; staging])`, `0.0.0-dev` for a local build.

Things the web side and server need to know:
- The sign-in key is read with a biometric prompt every time, and **saving also prompts on Android** (a Keystore key that needs the person for every use cannot
  encrypt without them); iOS saves without a prompt and prompts on read. A new fingerprint or face on the phone invalidates the key on both: `readSignInKey`
  then returns null once and the person signs in the normal way.
- **iOS push token is the raw APNs device token (hex), Android's is the FCM token.** The reference's iOS shell does not link the Firebase iOS SDK (adding a Swift package to
  the Capacitor-managed `CapApp-SPM` or the hand-edited project was too risky unverified). So the server must send iOS pushes through APNs directly (a p8 APNs
  key, another secret for the guided form) or the project adds Firebase's SDK to the Xcode project and swaps `getPushToken`. This is a design decision for you.
- App links: the server must serve `/.well-known/assetlinks.json` (package `androidApplicationId`, the SHA-256 of the **Play App Signing** certificate, which only exists after
  the first Play upload) and `/.well-known/apple-app-site-association` (`<TeamID>.<iosBundleId>`, paths = `linkPaths`). The manifest and entitlement are done.
  Capabilities needed on the Apple App ID: Associated Domains, and Push Notifications when `push` is true.
- Offline: when the server cannot be reached the shell shows `www/offline.html` with a Try again button (`server.errorPath`); the generated page reloads by itself on `online`.
- iOS deployment target is 16.4 (Tailwind 4's floor, as the reference decided), iPhone only, portrait only. Default Capacitor launcher icons and splash are still in
  `android/app/src/main/res` and `ios/App/App/Assets.xcassets`: a human step (app icon) before a store release.

## Not proven

- **Nothing iOS was built or run** (no macOS): the Swift plugin, the hand-edited `project.pbxproj` (checked only for balanced braces, unique ids and by the tests' textual
  invariants), the entitlements, the storyboard and `check-ios-variant.mjs`. `cap add ios` and `cap sync ios` do work on Linux and generated the base project.
- Nothing ran on a device or emulator (no KVM): the biometric Keystore code, push delivery, app-link verification and the offline page are compiled (Android) but not exercised.
- `ios/ExportOptions.plist` holds three markers for CI to fill; its exact keys for `app-store-connect` export are from memory of Xcode 16, unverified.

## Alignment with the CI notes (checked against notes-ci.md, 'contract')

Matches: app.json fields and the staging overlay (same shallow merge as `mobile/ci/app-field.mjs`), the script names, both output paths, the Firebase file paths
(both git-ignored), `SHELL_VERSION` and `SHELL_BUILD_NUMBER`, `mobile/tests/*.test.mjs`. Changes made here for it: `android:bundle` accepts the workflow's
`-Pandroid.injected.signing.*` arguments (after `--`) and then does not demand the `ANDROID_KEY*` variables (proven with a throwaway keystore); the build version of iOS
now lives in a git-ignored `ios/Version.generated.xcconfig` so a versioned build leaves the committed tree clean. Mismatches left for the CI side:
1. The iOS job must export `SHELL_VERSION` (and `SHELL_BUILD_NUMBER`) to `npm run ios:configure`: `Info.plist`'s `AppShellVersion` (what `getInfo().version` and `check-ios-variant.mjs`
   report) is written there; the `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` given to `xcodebuild` override the project's own and agree with it.
2. `APP_VARIANT=staging` must also be set on `npm run ios:configure`, or the committed identity (production) is what `xcodebuild` builds; it rewrites the committed `ios/Variant.xcconfig` in the job's checkout only.
3. The notes expect the Release configuration to take `CODE_SIGN_STYLE=Manual`, `DEVELOPMENT_TEAM`, `PROVISIONING_PROFILE`, `CODE_SIGN_IDENTITY` from the command line: the project has Automatic in both configurations and no hard-coded team, so the command-line values win. No `ExportOptions.plist` is needed, but `ios/ExportOptions.plist` is committed as a template; the workflow writes its own, so the file can be deleted.
4. The Android job's `mobile/ci/` files are in the same `mobile/` folder; `npm test` globs only `mobile/tests/*.test.mjs`, so CI's own tests there run too under the same glob if named `*.test.mjs`.
