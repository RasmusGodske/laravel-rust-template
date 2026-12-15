---
description: "Background for the CI, secrets and guided-form step of the mobile app recipe: what each file does, the contract with the shell, the settings only a person can make, and what is not proven."
---

# CI, secrets and the guided form: what to know

Background for [steps.md](steps.md), step 4.

## Files to copy (from `reference/` to the project root, same paths)

| From | To | What |
| --- | --- | --- |
| `.github/workflows/mobile-android.yml` | same | debug build on every shell change; sign and upload to Play internal testing from main or by hand |
| `.github/workflows/mobile-ios.yml` | same | macOS archive and TestFlight upload, main-push (shell paths only) or by hand; never on a pull request |
| `.github/actions/fetch-mobile-secrets/{action.yml,fetch.mjs}` | same | installs the pinned `bws`, fetches by name, masks, exports; stops cleanly when credentials are missing |
| `mobile/secrets/{secrets.json,names.mjs,guide.mjs}` | same | the catalogue (one source), the naming and notes, the guided form |
| `mobile/ci/{build-version,app-field,upload-play,download-profile}.mjs` | same | the version of a build, one field of `app.json`, the Play upload, the Apple profile download |
| `tests/mobile/tests/*.mjs` | **`mobile/tests/`** | the node tests (note the path: `tests/mobile/tests/` in the recipe is `mobile/tests/` in the project, because the template's `tests-mirror-modules` check forbids a `tests/mobile` folder) |
| `human-steps.md` | stays in `recipes/mobile-app/` | the form prints links to `recipes/mobile-app/human-steps.md#...`; **link it from the recipe's README**, or the `docs` check (R1) fails: "not reachable from the root README" |

Root `package.json` scripts to add (keys in the template's order, sorted as the file keeps them):

```json
"secrets:guide": "node mobile/secrets/guide.mjs",
"test:mobile": "node --test mobile/tests/*.test.mjs"
```

No new npm dependency: `names.mjs`, `guide.mjs`, `fetch.mjs` and the scripts use only Node's own modules; the tests use `yaml`, which the
project root already has (the android workflow runs a root `npm ci --ignore-scripts` for it).

## What these files expect of the rest of the recipe (the contract)

`mobile/app.json`: `name`, `slug` (kebab-case), `androidApplicationId`, `iosBundleId`, `scheme`, `serverUrl`, `environment` (`production`).
An optional `mobile/app.staging.json` holds the fields that differ for the staging app; `APP_VARIANT=staging` layers it over `app.json`
(`mobile/ci/app-field.mjs` does that for the workflows; the shell's own build must do the same).

`mobile/package.json` scripts the workflows call (from `mobile/`): `sync` (cap sync + whatever generates), `android:debug`,
`android:bundle` (takes extra Gradle arguments after `--`; the workflow passes `-Pandroid.injected.signing.*`), `ios:configure` (writes the
bundle id, name and scheme of `APP_VARIANT` into the Xcode project). Output paths: `mobile/android/app/build/outputs/apk/debug/*.apk`,
`mobile/android/app/build/outputs/bundle/release/app-release.aab`; the iOS project `mobile/ios/App/App.xcodeproj`, scheme `App`; Firebase
files go to `mobile/android/app/google-services.json` and `mobile/ios/App/App/GoogleService-Info.plist` (never committed: add both to `.gitignore`).

Environment variables the native builds must read: `SHELL_VERSION` (calendar version, Android `versionName`) and `SHELL_BUILD_NUMBER`
(Android `versionCode`, from `harness/release/version.mjs build-number`). On iOS the workflow passes `MARKETING_VERSION=$SHELL_MARKETING_VERSION`
(the day, three numbers, because an iPhone version has at most three) and `CURRENT_PROJECT_VERSION=$SHELL_BUILD_NUMBER` to `xcodebuild`.
The Release configuration must allow manual signing with the profile passed as `PROVISIONING_PROFILE` and the team `DEVELOPMENT_TEAM`
(the export options are written by the workflow, so no `ExportOptions.plist` needs committing).

`mobile/tests/` also holds the shell's own tests (if the shell part keeps tests there, keep ours as separate `*.test.mjs` files; the
android workflow runs `node --test mobile/tests/*.test.mjs`).

## Settings only a person can make

- GitHub, repository **Settings, Secrets and variables, Actions**: the secret `BITWARDEN_MOBILE_READER_TOKEN` (the read-only machine
  account's token). It is the only secret; see `human-steps.md`, step 8. A repository secret, not an environment: nothing reads it from a pull
  request's iOS job because there is none, and the upload job refuses pull requests.
- Nothing else. The workflows declare their own permissions (`contents: read`, plus `actions: read` for the build counter).

## Checks the new files satisfy (run in a fresh copy, see the report)

- `workflow-actions` (R22): only `actions/*` and `./` actions. This is why Google Play upload, Apple profile download and TestFlight upload
  are scripts and `run` steps (`upload-play.mjs`, `download-profile.mjs`, `xcrun altool`) and not the usual third-party actions.
- Digest pins: `actions/checkout@11d5960... # v4.4.0`, `actions/setup-node@49933ea... # v4.4.0`, `actions/upload-artifact@ea165f8... # v4.6.2`,
  `actions/setup-java@c1e3236... # v4.8.0` (looked up: `git/ref/tags/v4.8.0` of actions/setup-java is that commit). The `bws` zips are pinned by
  version 2.1.0 and sha256 (Linux x86_64 `ba8233c3...`, macOS universal `28615954...`, checked against Bitwarden's published checksums file and recomputed).
- `tests-mirror-modules` (R24): no `tests/mobile`. `docs` (R1): link `human-steps.md`. `recipes` (R27): the README, steps, a changelog.
- `npm run lint`, `prettier --check`: the node tests are formatted with the project's Prettier config.
- Renovate: `renovate.json` enables `github-actions`; the pinned digests keep it quiet. `bws` is a downloaded binary Renovate cannot see: bump
  `version`, the two checksums and the asset names in `action.yml` by hand when Bitwarden publishes a new release (the changelog of the recipe should say so).

## Cost and safety rules the tests pin (`mobile/tests/workflows.test.mjs`)

iOS has no `pull_request` trigger and no unfiltered push; the macOS job `needs` the Linux `credentials` job and runs only when it said
`ready == 'true'` (so missing credentials never spend a macOS minute); concurrency cancels older iOS runs; every job has a timeout; uploads never run on a
pull request; the signing steps all carry `if: steps.credentials.outputs.ready == 'true'`; every `uses:` is pinned by digest; the reader token is
the only secret expression and no other workflow mentions it; no `set -x`.

## Not proven here (be exact in the PR)

- The iOS workflow and `download-profile.mjs` have never run: there is no macOS runner, no Apple account here. They are linted (`actionlint` 1.7.12, clean) and the YAML rules
  are tested; nothing in them has been executed.
- `upload-play.mjs` has never talked to Google; its JWT/edit/commit sequence follows the documented Google Play Developer API.
- `fetch-mobile-secrets` is proven against a fake `bws` only (names, masking, multi-line values, missing/optional, refused token, staging names). The real CLI's
  `secret list -o json` output shape (`key`, `value`) is the documented one; its flags were checked against `bws 2.1.0 --help`.
- The guided form is proven against a fake `bws`; a real project is untried. `bws secret create` takes the value as an argument, so it is visible in this
  machine's process list for the instant the command runs.
- Version counter: counts today's runs of the workflow through the GitHub API (needs `actions: read`); more than 99 builds of one workflow in a day fails
  loudly rather than going backwards.
