---
description: The instructions an agent follows to add the mobile app (Capacitor shell, push, biometric sign-in, app links, offline banner, CI and Bitwarden secrets) to a project made from the template.
---

# Steps: mobile app

Read [README.md](README.md) and [human-steps.md](human-steps.md) first; [shell-notes.md](shell-notes.md) and [ci-notes.md](ci-notes.md) hold the background of steps 3 and 4. Work in the project's own layout: if it moved a folder this recipe
names, use the new place. `reference/` holds the new files whole, at the paths they have in the template (`reference/mobile/` becomes
`mobile/`); `tests/` holds the tests.

**Interactive:** show the plan, ask for the app's identity (step 2), and tell the person the human steps at the start (the list in the README's
front matter, detailed in `human-steps.md`); check for yourself that each is done before the step that needs it. **Headless:** do everything
that needs no account, and put every human step in the pull request as a checklist. Nothing here needs a real account to finish: the project
builds and tests green without them, and the signed builds and uploads stop cleanly at "credentials missing".

**Never read Bitwarden, a keystore, a key file or a token yourself**, and never ask the person to paste one into the chat: the guided form
(`npm run secrets:guide`) is for a person, at their own terminal.

## 1. Check it fits, and the tools

- The project has the `identity` modules, the mobile area (`/mobile/auth`, `/mobile/app`) and `web_shell/modules/mobile`. If not, stop and say so.
- `node --version` is 22 or later, `cargo` works.
- **JDK 21 and the Android SDK** (platform 36, build-tools 36.0.0, platform-tools) are needed to build Android. The dev container does not have
  them and cannot rebuild itself from inside. If `java -version` or `$ANDROID_HOME` is missing, add this to `.devcontainer/Dockerfile`, before the
  `ENV SCCACHE_DIR` line (written for the template's image; **not built when the recipe was proven**, so say so), tell the person to rebuild the
  dev container (a human step), and meanwhile continue: everything except the Android build can be done and tested.

  ```dockerfile
  # The mobile app: JDK 21 and the Android SDK (platform 36), which build the Android shell in mobile/
  USER root
  RUN apt-get update && apt-get install -y --no-install-recommends openjdk-21-jdk-headless && rm -rf /var/lib/apt/lists/*
  USER ${USERNAME}
  ENV JAVA_HOME=/usr/lib/jvm/default-java
  ENV ANDROID_HOME=${HOME}/android-sdk
  ENV ANDROID_SDK_ROOT=${ANDROID_HOME}
  RUN set -eux; mkdir -p ${ANDROID_HOME}/cmdline-tools; \
      curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdline-tools.zip; \
      unzip -q /tmp/cmdline-tools.zip -d ${ANDROID_HOME}/cmdline-tools && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest && rm /tmp/cmdline-tools.zip; \
      yes | ${ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager --licenses >/dev/null; \
      ${ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
  ```
  A person on a laptop can instead install both under their home folder; `mobile/scripts/gradle.mjs` only needs `ANDROID_HOME` and Java on the path.
- `bws` (the Bitwarden Secrets Manager CLI, https://bitwarden.com/help/secrets-manager-cli/) is for the person's own terminal and is not needed to apply the recipe.

## 2. Ask for the app's identity

Ask the person for (headless: use clearly marked placeholders and list them in the pull request): the app's **name** (as on the home screen),
its **slug** (kebab-case; also the first part of every secret's name), the **Android application id** and the **iOS bundle id** (reverse domain,
e.g. `com.example.myapp`, normally the same; they cannot be changed after the first store upload), the **scheme** (lowercase, letters only, the
sign-in hand-back `<scheme>://`), and the **server URL** (https, the page the app opens: the template's phone pages live under `/mobile`, so
`https://app.example.com/mobile`; its host is the app-link host).
They go into `mobile/app.json` and nowhere else.

## 3. The shell

1. Copy `reference/mobile/` to `mobile/`, and the tests: copy the files of `tests/mobile/` to `mobile/tests/` (flat; the template's `tests-mirror-modules`
   check allows nothing but `tests/modules` and `tests/browser` under `tests/`). Keep the whole `recipes/mobile-app/` folder in the project too (the template's
   `docs` and `recipes` checks look at it, and `human-steps.md` is linked from the guided form); it is large because `reference/` is in it, and that is expected.
2. Edit `mobile/app.json` with the identity from step 2 (`linkPaths` stays as it is unless the project's invite and magic-link routes differ from
   `/mobile/auth` and `/auth`; `push` stays `false` until the Firebase setup is done). Run `cd mobile && npm ci --ignore-scripts && npm run configure`:
   it may rewrite two committed files (the app-link paths in the Android manifest and `ios/Variant.xcconfig`); commit them if it changed any.
3. The optional staging app: keep `mobile/app.staging.json` and fill it in only if the person wants one; otherwise delete it (the tests then skip the
   staging cases), and say in the pull request that the README explains how to add it later. It is never required.
4. `mobile/.gitignore` covers the shell's own generated and secret files, so nothing at the root needs ignoring. The root ESLint, Prettier and tsconfig look
   only at `resources harness tests`, so they never see `mobile/`.
5. Root `package.json`, scripts: `"secrets:guide": "node mobile/secrets/guide.mjs"` and `"test:mobile": "node --test mobile/tests/*.test.mjs"`. In
   `harness/qa.sh`, after the `check tests` step, add `step "mobile shell tests" npm run test:mobile`, so `npm run qa` (and CI) runs them.
6. `renovate.json`: add `"gradle"` and `"gradle-wrapper"` to `enabledManagers`, or the Android libraries are never updated. (`mobile/package.json` is
   found by the `npm` manager already.) Say in the pull request that Gradle advisories are not watched by `osv-scanner` (it reads lock files only).
7. Verify, if the tools are there: `cd mobile && npm run sync && npm run android:debug` produces `mobile/android/app/build/outputs/apk/debug/app-debug.apk`;
   `npm run android:bundle` without the signing variables must fail with an error that starts `Release signing credentials missing`; `npm test` passes.
   Without Java and the SDK, run `npm test` (the Java test skips itself) and say that the Android build was not proven here.
8. iOS cannot be built on Linux. Do not claim it works: the Swift code, the Xcode project and the iOS workflow are proven only by their tests and by the
   first run on a Mac, which stops at "credentials missing" until the Apple secrets exist.

## 4. CI and secrets

1. Copy `reference/.github/` to `.github/` (two workflows and the `fetch-mobile-secrets` action). `mobile/secrets/` (the catalogue and the guided form) and
   `mobile/ci/` came with the shell copy of step 3. Keep `recipes/mobile-app/human-steps.md` in the project: the form links to it.
2. The one GitHub secret is `BITWARDEN_MOBILE_READER_TOKEN`, a human step (repository secret; see `human-steps.md`). Without it the workflows still build
   Android debug builds and stop, green, at "credentials missing" before any signing, upload or macOS minute.
3. Check the cost rules still hold in the project after your edits (`mobile/tests/workflows.test.mjs` pins them): iOS has no `pull_request` trigger and
   no push without `paths:`, and the macOS job needs the Linux `credentials` job. **Never add a trigger to the iOS workflow.**
4. If the project already has `CI` required checks in `.github/repository-settings.json`, do not add the mobile jobs to them: they run only when `mobile/` changes.
5. Run `node harness/checks/run.mjs`: `workflow-actions` (only GitHub's actions, pinned by digest), `docs` (the new markdown is linked from a README),
   `pinned-dependencies` and the rest must pass.

## 5. The server, the web pages and the tests

Follow [steps-backend.md](steps-backend.md): it copies the new modules, applies the edits to existing files, generates the types and says which environment variables switch each part on. It also says what was proven and what was not.

## 6. Prove it, then record it

Run `cargo fmt`, `npm run types:generate`, `cargo test`, `npm run test:component`, `npm run test:mobile`, `cd mobile && npm test`, then `npm run qa`. Every existing
check and every test of the recipe must pass. In the pull request say exactly what was proven and what was not (the Android debug build, the iOS build,
a device, the signed upload, push delivery, biometrics on a phone).

Record it in `template-origin.json`: under `recipes`, `"mobile-app": "1.0.0"`.

## 7. Hand over to the person

List, in the pull request or to the person, the human steps still open (the README's `human-steps`): rebuild the dev container if it lacked the JDK and SDK;
create the Bitwarden project and the two machine accounts; the GitHub secret; the Apple, Google and Firebase accounts; `npm run secrets:guide` to store each
value; the app icon and splash (the default Capacitor ones are in the project); the first Play upload by hand (Google takes none by API for an app that has
never had a build); then the Play App Signing SHA-256 into the app-link settings (`APP_LINK_ANDROID_SHA256_FINGERPRINTS`) once Google has made it.
